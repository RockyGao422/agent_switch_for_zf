import { useState } from 'react';
import type { AgentId } from '@/types';
import { AGENTS } from '@/constants/agents';
import { launchAgent, type BridgeResult } from '@/services/bridge';
import { copyToClipboard, readFromClipboard } from '@/services/clipboardService';
import { ExternalLink, Send, ClipboardPaste, Copy, Check, AlertTriangle, Bot } from 'lucide-react';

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

  const agent = AGENTS[agentId];

  const handleLaunch = async () => {
    setIsLaunching(true);
    const result = await launchAgent(agentId, questionText);
    setBridgeResult(result);
    setIsLaunching(false);
    if (result.success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleWebFallback = async () => {
    await copyToClipboard(questionText);
    const w = window.open(agent.webUrl, '_blank', 'noopener,noreferrer');
    if (w && !w.closed) {
      setBridgeResult({ method: 'web', success: true });
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } else {
      setBridgeResult({
        method: 'none',
        success: false,
        message: '浏览器拦截了弹窗，请在下方手动粘贴回答，或点击浏览器图标后手动打开网页版',
      });
    }
  };

  const handlePasteFromClipboard = async () => {
    const text = await readFromClipboard();
    if (text && text.trim() !== questionText.trim() && text.trim().length > 10) {
      setPasteText(text);
    } else if (!text) {
      setPasteText('');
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
              桥接到 {agent.name}
            </p>
            <p className="text-[11px] text-slate-400">
              {copied ? '问题已复制，请打开应用获取回答' : '点击下方按钮开始提问'}
            </p>
          </div>
        </div>

        {/* Error message when popup blocked */}
        {bridgeResult && !bridgeResult.success && bridgeResult.message && (
          <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-700 dark:text-amber-300">
              {bridgeResult.message}
            </p>
          </div>
        )}

        {/* Main action buttons */}
        <div className="flex gap-2">
          <button
            onClick={handleLaunch}
            disabled={isLaunching}
            className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-sm font-semibold text-white transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 shadow-md hover:shadow-lg"
            style={{
              background: `linear-gradient(135deg, ${agent.darkColor}, ${agent.darkColor}dd)`,
            }}
          >
            {isLaunching ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                正在打开...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                {copied ? '已复制 ✓' : `复制问题并打开 ${agent.name}`}
              </>
            )}
          </button>
          <button
            onClick={handleWebFallback}
            className="flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
          >
            <ExternalLink className="w-4 h-4" />
          </button>
        </div>

        {/* Bridge result success feedback */}
        {bridgeResult?.success && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
            <Check className="w-4 h-4 text-green-500" />
            <p className="text-xs text-green-700 dark:text-green-300">
              {bridgeResult.method === 'deeplink'
                ? `已复制问题并尝试打开 ${agent.name} 应用。请在应用内粘贴问题（如未自动填充），获取回答后复制回答，返回此页面粘贴。`
                : `已复制问题并打开 ${agent.name} 网页版。请粘贴问题并获取回答，然后复制回答返回此页面。`}
            </p>
          </div>
        )}

        {/* Divider */}
        <div className="flex items-center gap-3">
          <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
          <span className="text-xs text-slate-400 font-medium">粘贴回答</span>
          <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
        </div>

        {/* Paste area */}
        <div className="flex gap-2">
          <div className="flex-1">
            <textarea
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="将从 AI 获取的回答粘贴到这里..."
              rows={3}
              className="w-full resize-none rounded-xl px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400 placeholder:text-slate-400 text-slate-700 dark:text-slate-200 transition-all"
            />
          </div>
          <div className="flex flex-col gap-2">
            <button
              onClick={handlePasteFromClipboard}
              className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all"
              title="读取剪贴板"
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

        {/* Hint */}
        <p className="text-[10px] text-slate-400 text-center">
          提示：在 {agent.name} 中获取回答后，复制回答内容，点击左侧「读取剪贴板」或直接粘贴到上方输入框保存
        </p>
      </div>
    </div>
  );
}
