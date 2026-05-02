import { useAgentContext } from '@/context/AgentContext';
import { AGENTS } from '@/constants/agents';
import { Download, Bot } from 'lucide-react';
import type { AgentId } from '@/types';

export function AgentToggle() {
  const { currentAgentId, setCurrentAgentId, appDetection } = useAgentContext();

  return (
    <div className="flex items-center gap-0.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 shadow-inner">
      {(Object.keys(AGENTS) as AgentId[]).map((agentId) => {
        const agent = AGENTS[agentId];
        const isActive = currentAgentId === agentId;
        const isInstalled = appDetection[agentId] !== false;

        return (
          <button
            key={agentId}
            onClick={() => setCurrentAgentId(agentId)}
            className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
              isActive
                ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-100 shadow-sm scale-105'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
            } ${!isInstalled ? 'opacity-50' : ''}`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>{agent.name}</span>
            {!isInstalled && (
              <Download className="w-3 h-3 text-amber-500" />
            )}
          </button>
        );
      })}
    </div>
  );
}
