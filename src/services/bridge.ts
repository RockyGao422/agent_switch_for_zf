import type { AgentId } from '@/types';
import type { BridgeLaunchResult, BridgeSendMode, NativeAttachment } from '@/native/LocalAgentBridge';
import { AGENTS } from '@/constants/agents';
import { getNativeBridge, isNativePlatform } from '@/native/LocalAgentBridge';
import { copyToClipboard } from './clipboardService';

export type { BridgeLaunchResult, BridgeSendMode };

export interface BridgeResult {
  method: 'share_intent' | 'clipboard_open' | 'web' | 'none';
  status: 'shared_to_agent' | 'opened_with_clipboard' | 'not_installed' | 'unsupported' | 'error' | 'web_opened';
  success: boolean;
  message?: string;
}

/**
 * Send question to agent.
 *
 * - On native Android: uses Capacitor bridge for Intent sharing or clipboard+open
 * - On web/desktop: falls back to copy-to-clipboard + window.open
 */
export async function sendQuestionToAgent(
  agentId: AgentId,
  questionText: string,
  attachments?: NativeAttachment[],
): Promise<BridgeResult> {
  const bridge = getNativeBridge();

  if (bridge) {
    return sendViaNativeBridge(bridge, agentId, questionText, attachments);
  }

  return sendViaWebFallback(agentId, questionText);
}

async function sendViaNativeBridge(
  bridge: NonNullable<ReturnType<typeof getNativeBridge>>,
  agentId: AgentId,
  questionText: string,
  attachments?: NativeAttachment[],
): Promise<BridgeResult> {
  const config = AGENTS[agentId];

  // Check if sharing is supported
  const hasAttachments = attachments && attachments.length > 0;
  const mimeType = hasAttachments ? (attachments![0].mimeType) : 'text/plain';

  const shareCheck = await bridge.canShareToAgent({ agentId, mimeType });

  const mode: BridgeSendMode = shareCheck.supported ? 'share' : 'clipboard_open';

  const nativeResult: BridgeLaunchResult = await bridge.sendQuestionToAgent({
    agentId,
    text: questionText,
    attachments,
    mode,
  });

  switch (nativeResult.status) {
    case 'shared_to_agent':
      return {
        method: 'share_intent',
        status: 'shared_to_agent',
        success: true,
        message: `已通过系统分享发送给 ${config.name}，请在 ${config.name} 中确认发送`,
      };
    case 'opened_with_clipboard':
      return {
        method: 'clipboard_open',
        status: 'opened_with_clipboard',
        success: true,
        message: `已复制问题并打开 ${config.name}，请粘贴后发送`,
      };
    case 'not_installed':
      return {
        method: 'none',
        status: 'not_installed',
        success: false,
        message: `${config.name} 未安装，请下载后使用`,
      };
    case 'unsupported':
    case 'error':
    default:
      // Last resort: copy + open web
      return sendViaWebFallback(agentId, questionText);
  }
}

async function sendViaWebFallback(agentId: AgentId, questionText: string): Promise<BridgeResult> {
  const config = AGENTS[agentId];
  const copied = await copyToClipboard(questionText);

  if (!copied) {
    return {
      method: 'none',
      status: 'error',
      success: false,
      message: '无法复制到剪贴板',
    };
  }

  const isMobile = /android|iphone|ipad|ipod/i.test(navigator.userAgent);

  if (isMobile) {
    // Try deep link quickly, then web
    await tryMobileDeepLink(config.deepLinkScheme, config.packageName);
  }

  const url = buildWebUrl(config.webUrl, questionText);
  const w = window.open(url, '_blank', 'noopener,noreferrer');

  if (!w || w.closed) {
    return {
      method: 'none',
      status: 'error',
      success: false,
      message: '浏览器拦截了弹窗，请允许弹窗后重试，或使用下方粘贴区域',
    };
  }

  return {
    method: 'web',
    status: 'web_opened',
    success: true,
    message: `已复制问题并在浏览器中打开 ${config.name}，请粘贴问题获取回答`,
  };
}

function buildWebUrl(baseUrl: string, questionText: string): string {
  const encoded = encodeURIComponent(questionText);
  if (baseUrl.includes('chat.deepseek.com')) return `${baseUrl}?q=${encoded}`;
  if (baseUrl.includes('doubao.com')) return `${baseUrl}?prompt=${encoded}`;
  return `${baseUrl}?text=${encoded}`;
}

function tryMobileDeepLink(scheme: string, packageName: string): Promise<void> {
  return new Promise((resolve) => {
    const timeout = setTimeout(() => resolve(), 600);
    const onHide = () => {
      clearTimeout(timeout);
      document.removeEventListener('visibilitychange', onHide);
      resolve();
    };
    document.addEventListener('visibilitychange', onHide);

    if (/android/i.test(navigator.userAgent)) {
      const intentUrl = `intent://chat#Intent;scheme=${scheme.replace('://', '')};package=${packageName};end`;
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.src = intentUrl;
      document.body.appendChild(iframe);
      setTimeout(() => {
        if (document.body.contains(iframe)) document.body.removeChild(iframe);
      }, 500);
    } else {
      window.open(scheme.includes('://') ? scheme : scheme + '://', '_blank');
    }
  });
}
