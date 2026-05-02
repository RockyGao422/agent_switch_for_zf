import type { LevelInfo } from '@/types';
import { MessageSquareText, CalendarDays, TrendingUp } from 'lucide-react';

interface Props {
  levelInfo: LevelInfo;
  perAgent: { deepseek: number; doubao: number };
}

export function StatsSummary({ levelInfo, perAgent }: Props) {
  const total = perAgent.deepseek + perAgent.doubao;

  return (
    <div className="grid grid-cols-3 gap-3">
      <div className="rounded-2xl glass-card p-4 text-center">
        <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-900/20 flex items-center justify-center mx-auto mb-2">
          <MessageSquareText className="w-5 h-5 text-primary-500" />
        </div>
        <p className="text-xl font-bold text-slate-800 dark:text-slate-100">
          {total}
        </p>
        <p className="text-[11px] text-slate-400 font-medium mt-0.5">近90天提问</p>
      </div>
      <div className="rounded-2xl glass-card p-4 text-center">
        <div className="w-10 h-10 rounded-xl bg-green-50 dark:bg-green-900/20 flex items-center justify-center mx-auto mb-2">
          <CalendarDays className="w-5 h-5 text-green-500" />
        </div>
        <p className="text-xl font-bold text-slate-800 dark:text-slate-100">
          {levelInfo.activeDays}
        </p>
        <p className="text-[11px] text-slate-400 font-medium mt-0.5">活跃天数</p>
      </div>
      <div className="rounded-2xl glass-card p-4 text-center">
        <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-900/20 flex items-center justify-center mx-auto mb-2">
          <TrendingUp className="w-5 h-5 text-amber-500" />
        </div>
        <p className="text-xl font-bold text-slate-800 dark:text-slate-100">
          {levelInfo.dailyAverage.toFixed(1)}
        </p>
        <p className="text-[11px] text-slate-400 font-medium mt-0.5">日均提问</p>
      </div>
    </div>
  );
}
