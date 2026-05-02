import { Plus, Sparkles } from 'lucide-react';
import { useConversationContext } from '@/context/ConversationContext';
import { useAgentContext } from '@/context/AgentContext';

export function SidebarHeader() {
  const { createConversation } = useConversationContext();
  const { currentAgentId } = useAgentContext();

  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-primary-500" />
        <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
          我的对话
        </span>
      </div>
      <button
        onClick={() => createConversation(currentAgentId)}
        className="p-1.5 rounded-xl bg-primary-500 text-white hover:bg-primary-600 transition-all hover:scale-105 active:scale-95 shadow-sm"
        aria-label="新建对话"
        title="开始新对话"
      >
        <Plus className="w-4 h-4" strokeWidth={2.5} />
      </button>
    </div>
  );
}
