import { useState } from 'react';
import { Trash2, Archive, MoreHorizontal, MessageSquare } from 'lucide-react';
import type { Conversation } from '@/types';
import { useConversationContext } from '@/context/ConversationContext';
import { AGENTS } from '@/constants/agents';
import { formatRelative } from '@/utils/date';

interface Props {
  conversation: Conversation;
}

export function ConversationItem({ conversation }: Props) {
  const { activeConversationId, switchConversation, deleteConversation, archiveConversation } =
    useConversationContext();
  const [showMenu, setShowMenu] = useState(false);

  const isActive = activeConversationId === conversation.id;
  const agent = AGENTS[conversation.agentId];

  return (
    <div
      className={`relative group px-4 py-3 cursor-pointer transition-all duration-150 ${
        isActive
          ? 'bg-primary-50/80 dark:bg-primary-900/20 border-l-[3px] border-l-primary-500'
          : 'border-l-[3px] border-l-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50'
      }`}
      onClick={() => conversation.id && switchConversation(conversation.id)}
    >
      <div className="flex items-start gap-3">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-sm"
          style={{
            background: isActive
              ? `linear-gradient(135deg, ${agent.darkColor}, ${agent.lightColor})`
              : `linear-gradient(135deg, ${agent.lightColor}, ${agent.darkColor})`,
          }}
        >
          <MessageSquare className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[13px] font-medium text-slate-700 dark:text-slate-300 truncate">
              {conversation.title}
            </h4>
          </div>
          <div className="flex items-center justify-between mt-0.5">
            <span className="text-xs text-slate-400 dark:text-slate-500 truncate max-w-[140px]">
              {conversation.firstMessagePreview || '新对话'}
            </span>
            <span className="text-[10px] text-slate-400 shrink-0 ml-1">
              {formatRelative(conversation.updatedAt)}
            </span>
          </div>
          {conversation.messageCount > 0 && (
            <span className="inline-block mt-1.5 text-[10px] px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500 font-medium">
              {conversation.messageCount} 条消息
            </span>
          )}
        </div>
      </div>

      {/* Context menu trigger */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          setShowMenu(!showMenu);
        }}
        className="absolute top-3 right-2 p-1 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 transition-all"
        aria-label="更多操作"
      >
        <MoreHorizontal className="w-3.5 h-3.5 text-slate-400" />
      </button>

      {/* Dropdown menu */}
      {showMenu && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
          <div className="absolute right-3 top-9 z-20 bg-white dark:bg-slate-800 rounded-xl shadow-xl border border-slate-200 dark:border-slate-700 py-1.5 min-w-[130px] animate-fade-in overflow-hidden">
            <button
              onClick={(e) => {
                e.stopPropagation();
                conversation.id && archiveConversation(conversation.id);
                setShowMenu(false);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <Archive className="w-3.5 h-3.5" />
              归档对话
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                if (confirm('确定要删除这个对话吗？')) {
                  conversation.id && deleteConversation(conversation.id);
                }
                setShowMenu(false);
              }}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              删除对话
            </button>
          </div>
        </>
      )}
    </div>
  );
}
