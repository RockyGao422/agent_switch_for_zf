import type { AgentId } from '@/types';
import { AGENTS } from '@/constants/agents';
import { copyToClipboard } from './clipboardService';

export interface BridgeResult {
  method: 'deeplink' | 'web' | 'none';
  success: boolean;
  message?: string;
}

export async function launchAgent(
  agentId: AgentId,
  questionText: string,
): Promise<BridgeResult> {
  const config = AGENTS[agentId];

  // Step 1: Copy to clipboard
  await copyToClipboard(questionText);

  // Step 2: Try deep link
  const deeplinkResult = await tryDeepLink(config.deepLinkScheme, config.packageName);
  if (deeplinkResult === 'launched') {
    return { method: 'deeplink', success: true };
  }

  // Step 3: Fall back to web
  const webOpened = openWebFallback(config.webUrl);
  if (!webOpened) {
    return {
      method: 'none',
      success: false,
      message: '弹窗被浏览器拦截，请使用手动粘贴方式或允许弹窗后重试',
    };
  }
  return { method: 'web', success: true };
}

function tryDeepLink(scheme: string, packageName: string): Promise<'launched' | 'failed'> {
  return new Promise((resolve) => {
    const timeout = setTimeout(() => resolve('failed'), 2000);

    const onVisibilityChange = () => {
      if (document.hidden) {
        clearTimeout(timeout);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        resolve('launched');
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Build URLs for different platforms
    const isAndroid = /android/i.test(navigator.userAgent);
    const deepLinkUrl = scheme.includes('://') ? scheme : scheme + '://';

    if (isAndroid) {
      // Android: use intent:// scheme wrapped in an iframe to avoid navigation
      const intentUrl = `intent://chat#Intent;scheme=${scheme.replace('://', '')};package=${packageName};end`;
      const iframe = document.createElement('iframe');
      iframe.style.display = 'none';
      iframe.src = intentUrl;
      document.body.appendChild(iframe);
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 500);
    } else {
      // iOS/Desktop: try location change in a way that doesn't destroy the page
      const link = document.createElement('a');
      link.href = deepLinkUrl;
      link.target = '_blank';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        if (document.body.contains(link)) {
          document.body.removeChild(link);
        }
      }, 500);
    }

    // Clean up listener after timeout
    setTimeout(() => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }, 2500);
  });
}

function openWebFallback(url: string): boolean {
  const w = window.open(url, '_blank', 'noopener,noreferrer');
  // Return whether we successfully opened a window (popup not blocked)
  return !!w && !w.closed;
}
