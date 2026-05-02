import type { AgentId } from '@/types';
import { Bot } from 'lucide-react';

interface Props {
  deepseekCount: number;
  doubaoCount: number;
  onFilterChange: (agentId?: AgentId) => void;
  activeFilter?: AgentId;
}

export function AgentUsageChart({
  deepseekCount,
  doubaoCount,
  onFilterChange,
  activeFilter,
}: Props) {
  const total = deepseekCount + doubaoCount || 1;
  const deepseekPercent = Math.round((deepseekCount / total) * 100);
  const doubaoPercent = 100 - deepseekPercent;

  return (
    <div className="rounded-2xl glass-card p-4">
      <div className="flex items-center gap-2 mb-4">
        <Bot className="w-4 h-4 text-slate-400" />
        <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300">
          AI 助手使用对比
        </h3>
        <span className="text-[10px] text-slate-400 ml-auto">近90天</span>
      </div>

      <div className="space-y-4">
        <button
          onClick={() => onFilterChange(activeFilter === 'deepseek' ? undefined : 'deepseek')}
          className="w-full text-left"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
              DeepSeek
            </span>
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              {deepseekCount} 次
              <span className="text-slate-400 font-normal ml-1">({deepseekPercent}%)</span>
            </span>
          </div>
          <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 to-sky-500 transition-all duration-700 ease-out shadow-sm"
              style={{ width: `${deepseekPercent}%` }}
            />
          </div>
        </button>

        <button
          onClick={() => onFilterChange(activeFilter === 'doubao' ? undefined : 'doubao')}
          className="w-full text-left"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
              豆包
            </span>
            <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              {doubaoCount} 次
              <span className="text-slate-400 font-normal ml-1">({doubaoPercent}%)</span>
            </span>
          </div>
          <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-pink-400 to-pink-500 transition-all duration-700 ease-out shadow-sm"
              style={{ width: `${doubaoPercent}%` }}
            />
          </div>
        </button>
      </div>
    </div>
  );
}
