import { useState, useEffect, useRef } from 'react';
import type { AgentId } from '@/types';
import { AGENTS } from '@/constants/agents';
import { sendQuestionToAgent, type BridgeResult } from '@/services/bridge';
import { copyToClipboard, readFromClipboard } from '@/services/clipboardService';
import { ExternalLink, Send, ClipboardPaste, Check, AlertTriangle, Bot, ArrowLeft, Share2, Clipboard } from 'lucide-react';

interface Props {
  agentId: AgentId;
  questionText: string;
  onResponseReceived: (text: string, status: 'completed' | 'failed' | 'manual') => void;
}

export function BridgeActionPanel({ agentId, questionText, onResponseReceived }: Props) {
  const [bridgeResult, setBridgeResult] = useState<BridgeResult | null>(null);
  const [pasteText, setPasteText] = useState('');
  const [isLaunching, setIsLaunching] = useState(false);
  const [copied, setCopied] = useState(false);
  const pasteRef = useRef<HTMLTextAreaElement>(null);
  const isMobile = /android|iphone|ipad|ipod/i.test(navigator.userAgent);

  const agent = AGENTS[agentId];

  // When user returns to this tab, auto-focus paste area and try clipboard
  useEffect(() => {
    if (!bridgeResult?.success) return;

    const handleVisibilityChange = async () => {
      if (!document.hidden && bridgeResult?.success) {
        // Auto-focus paste area
        setTimeout(() => pasteRef.current?.focus(), 300);

        // Try clipboard read
        const clipText = await readFromClipboard();
        if (
          clipText &&
          clipText.trim() !== questionText.trim() &&
          clipText.trim().length > 10
        ) {
          setPasteText(clipText);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [bridgeResult, questionText]);

  const handleLaunch = async () => {
    setIsLaunching(true);
    setCopied(true);
    const result = await sendQuestionToAgent(agentId, questionText);
    setBridgeResult(result);
    setIsLaunching(false);
    if (result.success) {
      setTimeout(() => pasteRef.current?.focus(), 500);
    }
    setTimeout(() => setCopied(false), 3000);
  };

  const handleWebFallback = async () => {
    await copyToClipboard(questionText);
    setCopied(true);
    const url = agent.webUrl;
    const w = window.open(url, '_blank', 'noopener,noreferrer');
    if (w && !w.closed) {
      setBridgeResult({ method: 'web', status: 'web_opened', success: true });
      setTimeout(() => pasteRef.current?.focus(), 500);
    } else {
      setBridgeResult({
        method: 'none',
        status: 'error',
        success: false,
        message: '浏览器拦截了弹窗，请在下方粘贴回答，或手动打开网页版',
      });
    }
    setTimeout(() => setCopied(false), 3000);
  };

  const handlePasteFromClipboard = async () => {
    const text = await readFromClipboard();
    if (text && text.trim() !== questionText.trim() && text.trim().length > 10) {
      setPasteText(text);
    }
  };

  const handleSavePasted = () => {
    const trimmed = pasteText.trim();
    if (!trimmed) return;
    onResponseReceived(trimmed, 'manual');
    setPasteText('');
    setBridgeResult(null);
  };

  return (
    <div className="mx-4 mb-4 bridge-panel-enter">
      <div className="rounded-2xl glass-card p-4 space-y-3">
        {/* Status indicator */}
        <div className="flex items-center gap-2">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center"
            style={{
              background: `linear-gradient(135deg, ${agent.lightColor}, ${agent.darkColor})`,
            }}
          >
            <Bot className="w-4 h-4 text-white" />
          </div>
          <div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              发送到 {agent.name}
            </p>
            <p className="text-[11px] text-slate-400">
              {copied
                ? '已复制问题，请在打开的页面中粘贴提问'
                : '点击按钮复制问题并打开 ' + agent.name}
            </p>
          </div>
        </div>

        {/* Main action */}
        <button
          onClick={handleLaunch}
          disabled={isLaunching}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white transition-all duration-200 hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50 shadow-md hover:shadow-lg"
          style={{
            background: `linear-gradient(135deg, ${agent.darkColor}, ${agent.darkColor}dd)`,
          }}
        >
          {isLaunching ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              正在连接到 {agent.name}...
            </>
          ) : bridgeResult?.status === 'shared_to_agent' ? (
            <>
              <Share2 className="w-4 h-4" />
              已分享到 {agent.name}，请确认发送
            </>
          ) : copied ? (
            <>
              <Check className="w-4 h-4" />
              已复制，请在 {agent.name} 中粘贴发送
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              {isMobile ? `发送到 ${agent.name}` : `复制问题并打开 ${agent.name}`}
            </>
          )}
        </button>

        {/* Secondary: manual web open */}
        {!bridgeResult?.success && (
          <button
            onClick={handleWebFallback}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            {isMobile ? '在浏览器中打开' : '重新打开网页版'}
          </button>
        )}

        {/* Error message */}
        {bridgeResult && !bridgeResult.success && bridgeResult.message && (
          <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-700 dark:text-amber-300">
              {bridgeResult.message}
            </p>
          </div>
        )}

        {/* Success feedback */}
        {bridgeResult?.success && (
          <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
            <div className="flex flex-col flex-1 gap-2">
              <div className="flex items-center gap-2">
                {bridgeResult.method === 'share_intent' ? (
                  <Share2 className="w-4 h-4 text-green-500" />
                ) : (
                  <Clipboard className="w-4 h-4 text-green-500" />
                )}
                <p className="text-xs font-medium text-green-700 dark:text-green-300">
                  {bridgeResult.method === 'share_intent'
                    ? `已通过系统分享发送给 ${agent.name}，请在 ${agent.name} 中确认发送`
                    : bridgeResult.method === 'clipboard_open'
                    ? `已复制问题并打开 ${agent.name}，请粘贴后发送`
                    : `${agent.name} 已在浏览器中打开`}
                </p>
              </div>
              <p className="text-[11px] text-green-600 dark:text-green-400 ml-6">
                获取回答后，复制或分享回答回到本 APP，粘贴至下方输入框并保存。
              </p>
            </div>
          </div>
        )}

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
          <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
            <ArrowLeft className="w-3 h-3" />
            在此粘贴回答
          </span>
          <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
        </div>

        {/* Paste area */}
        <div className="flex gap-2">
          <div className="flex-1">
            <textarea
              ref={pasteRef}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={`将从 ${agent.name} 获取的回答粘贴到这里，然后点击保存...`}
              rows={4}
              className="w-full resize-none rounded-xl px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400 placeholder:text-slate-400 text-slate-700 dark:text-slate-200 transition-all"
            />
          </div>
          <div className="flex flex-col gap-2">
            <button
              onClick={handlePasteFromClipboard}
              className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all"
              title="从剪贴板读取回答"
            >
              <ClipboardPaste className="w-4 h-4" />
            </button>
            <button
              onClick={handleSavePasted}
              disabled={!pasteText.trim()}
              className="p-2.5 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 text-white hover:from-primary-600 hover:to-primary-700 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg active:scale-95"
              title="保存回答"
            >
              <Check className="w-4 h-4" strokeWidth={3} />
            </button>
          </div>
        </div>

        {/* Keyboard shortcuts hint */}
        {!isMobile && (
          <p className="text-[10px] text-slate-400 text-center">
            操作流程：发送 → 在 {agent.name} 中 <kbd className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono">Ctrl+V</kbd> 粘贴提问 → 获取回答后 <kbd className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono">Ctrl+C</kbd> 复制 → 回到此页面 <kbd className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono">Ctrl+V</kbd> 粘贴并保存
          </p>
        )}
      </div>
    </div>
  );
}
