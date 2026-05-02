import { useState, useEffect } from 'react';
import { Sparkles, Smile, RefreshCw } from 'lucide-react';
import type { PersonalityTagRecord } from '@/types';
import { db } from '@/db';
import { todayStr } from '@/utils/date';
import { generateDailyTag } from '@/services/tagGenerator';
import { getQuestionsForDateAndAgent } from '@/services/statsCalculator';
import { useAgentContext } from '@/context/AgentContext';

export function DailyTag() {
  const [tag, setTag] = useState<PersonalityTagRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { currentAgentId } = useAgentContext();

  const loadTag = async (forceRefresh = false) => {
    setIsLoading(true);
    const today = todayStr();

    if (!forceRefresh) {
      const cached = await db.personalityTags
        .where('[date+agentId]')
        .equals([today, currentAgentId])
        .first();

      if (cached) {
        setTag(cached);
        setIsLoading(false);
        return;
      }
    }

    // Get today's questions filtered by agent
    const questionTexts = await getQuestionsForDateAndAgent(today, currentAgentId);

    if (questionTexts.length === 0) {
      setTag(null);
      setIsLoading(false);
      return;
    }

    const generated = generateDailyTag(today, currentAgentId, questionTexts);

    if (generated) {
      const record: PersonalityTagRecord = { ...generated, createdAt: new Date() };

      if (forceRefresh) {
        // Update existing record
        const existing = await db.personalityTags
          .where('[date+agentId]')
          .equals([today, currentAgentId])
          .first();
        if (existing?.id) {
          await db.personalityTags.update(existing.id, record);
          setTag({ ...record, id: existing.id });
        } else {
          const id = await db.personalityTags.add(record);
          setTag({ ...record, id });
        }
      } else {
        const id = await db.personalityTags.add(record);
        setTag({ ...record, id });
      }
    }
    setIsLoading(false);
  };

  useEffect(() => {
    loadTag();
  }, [currentAgentId]);

  if (isLoading) {
    return (
      <div className="rounded-2xl glass-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <div className="h-4 w-20 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
        </div>
        <div className="flex gap-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-200 dark:bg-slate-700 animate-pulse" />
          <div className="flex-1 space-y-2">
            <div className="h-5 w-32 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
            <div className="h-4 w-64 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!tag) {
    return (
      <div className="rounded-2xl glass-card p-4">
        <div className="flex items-center gap-2 mb-3">
          <Smile className="w-4 h-4 text-purple-400" />
          <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            今日人格画像
          </h3>
        </div>
        <div className="flex items-center gap-3 py-2">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-900/20 flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-purple-300" />
          </div>
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              今天还没有向 {currentAgentId === 'deepseek' ? 'DeepSeek' : '豆包'} 提问哦~
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              去聊聊天，让我来为你生成今日画像吧
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl glass-card p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-purple-400" />
          <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            今日人格画像
          </h3>
        </div>
        <button
          onClick={() => loadTag(true)}
          className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title="刷新标签"
        >
          <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
        </button>
      </div>
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-900/20 dark:to-pink-900/20 flex items-center justify-center shadow-sm">
          <span className="text-2xl">🎭</span>
        </div>
        <div>
          <h4 className="text-lg font-bold text-slate-800 dark:text-slate-100">
            {tag.tag}
          </h4>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            {tag.explanation}
          </p>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-purple-50 dark:bg-purple-900/20 text-purple-500 font-medium">
              基于今日 {tag.questionCount} 次提问
            </span>
            <span className="text-[10px] text-slate-400">🔒 仅你可见</span>
          </div>
        </div>
      </div>
    </div>
  );
}
