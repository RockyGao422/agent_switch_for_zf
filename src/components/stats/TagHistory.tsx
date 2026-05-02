import { useState, useEffect } from 'react';
import { History, Sparkles } from 'lucide-react';
import type { PersonalityTagRecord } from '@/types';
import { db } from '@/db';
import { formatDate } from '@/utils/date';

export function TagHistory() {
  const [tags, setTags] = useState<PersonalityTagRecord[]>([]);

  useEffect(() => {
    db.personalityTags
      .orderBy('date')
      .reverse()
      .limit(30)
      .toArray()
      .then(setTags);
  }, []);

  if (tags.length === 0) return null;

  return (
    <div className="rounded-2xl glass-card p-4">
      <div className="flex items-center gap-2 mb-3">
        <History className="w-4 h-4 text-slate-400" />
        <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300">
          人格标签历史
        </h3>
      </div>

      <div className="space-y-1">
        {tags.map((t) => (
          <div
            key={t.id}
            className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 flex items-center justify-center text-sm shadow-sm">
              🏷
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  {t.tag}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">
                  {formatDate(new Date(t.date))}
                </span>
              </div>
              <p className="text-xs text-slate-400 truncate mt-0.5">
                {t.explanation}
              </p>
            </div>
            <span className="text-[10px] text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
              {t.questionCount}次
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
