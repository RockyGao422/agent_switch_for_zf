import { useMemo } from 'react';
import { getDateRange, getMonthLabel } from '@/utils/date';
import { HeatmapCell } from './HeatmapCell';
import type { AgentId } from '@/types';
import { Calendar } from 'lucide-react';

interface Props {
  data: Map<string, number>;
  days: number;
  activeFilter?: AgentId;
  onFilterChange: (agentId?: AgentId) => void;
}

function getIntensity(count: number): number {
  if (count === 0) return 0;
  if (count <= 5) return 1;
  if (count <= 15) return 2;
  if (count <= 30) return 3;
  return 4;
}

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日'];

export function CalendarHeatmap({ data, days, activeFilter, onFilterChange }: Props) {
  const dateRange = useMemo(() => getDateRange(days), [days]);
  const maxCount = useMemo(() => {
    let max = 0;
    data.forEach((v) => { if (v > max) max = v; });
    return max;
  }, [data]);

  const weeks = useMemo(() => {
    const result: string[][] = [];
    let currentWeek: string[] = [];
    const firstDate = new Date(dateRange[0] + 'T00:00:00');
    const firstDayOfWeek = firstDate.getDay();
    const padding = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;
    for (let i = 0; i < padding; i++) currentWeek.push('');

    for (const date of dateRange) {
      currentWeek.push(date);
      const d = new Date(date + 'T00:00:00');
      if (d.getDay() === 0) {
        result.push(currentWeek);
        currentWeek = [];
      }
    }
    if (currentWeek.length > 0) result.push(currentWeek);
    return result;
  }, [dateRange]);

  return (
    <div className="rounded-2xl glass-card p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-400" />
          <h3 className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            提问热力图
          </h3>
        </div>
        <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
          {[
            { id: undefined, label: '全部' },
            { id: 'deepseek' as AgentId, label: 'DeepSeek' },
            { id: 'doubao' as AgentId, label: '豆包' },
          ].map(({ id, label }) => (
            <button
              key={label}
              onClick={() => onFilterChange(id)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                activeFilter === id
                  ? 'bg-white dark:bg-slate-700 text-primary-600 dark:text-primary-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        {/* Month labels */}
        <div className="flex mb-1 ml-7">
          {(() => {
            const labels: { weekIndex: number; label: string }[] = [];
            let lastMonth = '';
            weeks.forEach((week, weekIndex) => {
              for (const date of week) {
                if (date) {
                  const mLabel = getMonthLabel(date);
                  if (mLabel !== lastMonth) {
                    labels.push({ weekIndex, label: mLabel });
                    lastMonth = mLabel;
                  }
                  break; // Check first day of each week only
                }
              }
            });
            return labels.map(({ weekIndex, label }, i) => {
              const prevWeek = i > 0 ? labels[i - 1].weekIndex : weekIndex;
              const offset = (weekIndex - prevWeek) * 15;
              return (
                <div
                  key={`w${weekIndex}-${label}`}
                  className="text-[10px] text-slate-400 font-medium"
                  style={{ marginLeft: i === 0 ? 0 : offset }}
                >
                  {label}
                </div>
              );
            });
          })()}
        </div>

        <div className="flex gap-[2px]">
          <div className="flex flex-col gap-[2px] mr-0.5">
            {WEEKDAYS.map((day, i) => (
              <div key={i} className="w-5 h-3 flex items-center text-[9px] text-slate-400">
                {i % 2 === 1 ? day : ''}
              </div>
            ))}
          </div>

          <div className="flex gap-[2px]">
            {weeks.map((week, wi) => (
              <div key={wi} className="flex flex-col gap-[2px]">
                {week.map((date, di) => (
                  <HeatmapCell
                    key={`${wi}-${di}`}
                    date={date}
                    count={data.get(date) || 0}
                    intensity={getIntensity(data.get(date) || 0)}
                    maxCount={maxCount}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-end gap-1 mt-3">
        <span className="text-[10px] text-slate-400 mr-1">少</span>
        {['#F1F5F9', '#C7D2FE', '#818CF8', '#4F46E5', '#312E81'].map((color, i) => (
          <div key={i} className="w-3 h-3 rounded-sm" style={{ backgroundColor: color }} />
        ))}
        <span className="text-[10px] text-slate-400 ml-1">多</span>
      </div>
    </div>
  );
}
