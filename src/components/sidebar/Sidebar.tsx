import { useConversationContext } from '@/context/ConversationContext';
import { useAppContext } from '@/context/AppContext';
import { useAgentContext } from '@/context/AgentContext';
import { SidebarHeader } from './SidebarHeader';
import { SearchBar } from './SearchBar';
import { ConversationList } from './ConversationList';
import { EmptyState } from '@/components/common/EmptyState';
import { MessageSquarePlus } from 'lucide-react';

export function Sidebar() {
  const { sidebarOpen } = useAppContext();
  const { conversations, searchQuery } = useConversationContext();
  const { currentAgentId } = useAgentContext();

  const filtered = conversations.filter(
    (c) =>
      c.title.includes(searchQuery) || c.firstMessagePreview.includes(searchQuery),
  );

  return (
    <aside
      className={`fixed md:relative z-50 h-full w-72 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-r border-slate-200/60 dark:border-slate-700/50 flex flex-col transition-transform duration-300 ease-out shrink-0 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      }`}
    >
      <SidebarHeader />
      <SearchBar />

      <div className="flex-1 overflow-y-auto">
        {filtered.length > 0 ? (
          <ConversationList conversations={filtered} />
        ) : conversations.length === 0 ? (
          <EmptyState
            icon={MessageSquarePlus}
            title="开启你的 AI 之旅"
            description={`点击右上角 + 号，开始与 ${currentAgentId === 'deepseek' ? 'DeepSeek' : '豆包'} 对话`}
          />
        ) : (
          <div className="p-6 text-center">
            <p className="text-sm text-slate-400">没有找到匹配的对话</p>
            <p className="text-xs text-slate-400 mt-1">试试其他关键词吧</p>
          </div>
        )}
      </div>
    </aside>
  );
}
