import { useAgentContext } from '@/context/AgentContext';
import { useConversationContext } from '@/context/ConversationContext';
import { AGENTS } from '@/constants/agents';
import { AgentToggle } from './AgentToggle';
import { Bot } from 'lucide-react';

export function ChatHeader() {
  const { currentAgentId } = useAgentContext();
  const { activeConversation } = useConversationContext();
  const agent = AGENTS[currentAgentId];

  return (
    <div className="flex flex-col gap-3 px-4 py-3 border-b border-slate-100/80 dark:border-slate-800/80">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shadow-sm"
            style={{
              background: `linear-gradient(135deg, ${agent.lightColor}, ${agent.darkColor})`,
            }}
          >
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {activeConversation?.title || `与 ${agent.name} 对话`}
            </h2>
            <p className="text-[11px] text-slate-400">
              通过桥接向 {agent.name} 提问
            </p>
          </div>
        </div>
        <AgentToggle />
      </div>
    </div>
  );
}
