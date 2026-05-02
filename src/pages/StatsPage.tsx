import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { CalendarHeatmap } from '@/components/stats/CalendarHeatmap';
import { LevelDisplay } from '@/components/stats/LevelDisplay';
import { AgentUsageChart } from '@/components/stats/AgentUsageChart';
import { DailyTag } from '@/components/stats/DailyTag';
import { TagHistory } from '@/components/stats/TagHistory';
import { StatsSummary } from '@/components/stats/StatsSummary';
import { calculateLevel, getHeatmapData, getPerAgentStats } from '@/services/statsCalculator';
import type { LevelInfo } from '@/types';
import { DEFAULT_LEVEL_INFO } from '@/constants/levels';
import type { AgentId } from '@/types';

export function StatsPage() {
  const [levelInfo, setLevelInfo] = useState<LevelInfo>(DEFAULT_LEVEL_INFO);
  const [heatmapData, setHeatmapData] = useState<Map<string, number>>(new Map());
  const [perAgent, setPerAgent] = useState({ deepseek: 0, doubao: 0 });
  const [heatmapFilter, setHeatmapFilter] = useState<AgentId | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setIsLoading(true);
      const [level, heatmap, agentStats] = await Promise.all([
        calculateLevel(),
        getHeatmapData(90),
        getPerAgentStats(90),
      ]);
      setLevelInfo(level);
      setHeatmapData(heatmap);
      setPerAgent(agentStats);
      setIsLoading(false);
    }
    load();
  }, []);

  const handleHeatmapFilterChange = async (agentId?: AgentId) => {
    setHeatmapFilter(agentId);
    const data = await getHeatmapData(90, agentId);
    setHeatmapData(data);
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="h-8 w-32 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
        <div className="h-48 bg-slate-200 dark:bg-slate-700 rounded-2xl animate-pulse" />
        <div className="h-32 bg-slate-200 dark:bg-slate-700 rounded-2xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 space-y-6 pb-20">
      <div className="flex items-center gap-3">
        <Link to="/chat" className="p-1.5 -ml-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" aria-label="返回对话">
          <ArrowLeft className="w-5 h-5 text-slate-500" />
        </Link>
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200">使用统计</h2>
      </div>

      {/* Level display */}
      <LevelDisplay levelInfo={levelInfo} />

      {/* Summary */}
      <StatsSummary levelInfo={levelInfo} perAgent={perAgent} />

      {/* Today's tag */}
      <DailyTag />

      {/* Agent comparison */}
      <AgentUsageChart
        deepseekCount={perAgent.deepseek}
        doubaoCount={perAgent.doubao}
        onFilterChange={handleHeatmapFilterChange}
        activeFilter={heatmapFilter}
      />

      {/* Calendar heatmap */}
      <CalendarHeatmap
        data={heatmapData}
        days={90}
        activeFilter={heatmapFilter}
        onFilterChange={handleHeatmapFilterChange}
      />

      {/* Tag history */}
      <TagHistory />
    </div>
  );
}
