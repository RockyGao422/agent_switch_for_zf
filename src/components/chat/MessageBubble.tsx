import type { Message } from '@/types';
import { AGENTS } from '@/constants/agents';
import { formatTime } from '@/utils/date';
import { MessageMedia } from './MessageMedia';
import { Clock, Bot, User } from 'lucide-react';

interface Props {
  message: Message;
}

export function MessageBubble({ message }: Props) {
  const agent = AGENTS[message.agentId] || AGENTS.deepseek;
  const isUser = message.role === 'user';

  return (
    <div
      className={`flex gap-2.5 message-enter mb-5 ${
        isUser ? 'justify-end' : 'justify-start'
      }`}
    >
      {/* Avatar */}
      {!isUser && (
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-1 shadow-sm"
          style={{
            background: `linear-gradient(135deg, ${agent.lightColor}, ${agent.darkColor})`,
          }}
        >
          <Bot className="w-4 h-4 text-white" />
        </div>
      )}

      <div className={`${isUser ? 'items-end' : 'items-start'} flex flex-col max-w-[78%]`}>
        {/* Media attachments */}
        {message.media && message.media.length > 0 && (
          <div className="mb-1.5 space-y-1">
            {message.media.map((m) => (
              <MessageMedia key={m.id} media={m} />
            ))}
          </div>
        )}

        {/* Bubble */}
        {message.content && (
          <div
            className={`px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words ${
              isUser
                ? 'bg-gradient-to-br from-primary-500 to-primary-600 text-white rounded-2xl rounded-br-md shadow-md shadow-primary-500/20'
                : 'glass-card rounded-2xl rounded-bl-md text-slate-700 dark:text-slate-200'
            }`}
          >
            {message.content}
          </div>
        )}

        {/* Bridge status */}
        {!isUser && message.bridgeStatus === 'pending' && (
          <div className="flex items-center gap-1.5 mt-1.5 ml-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-900/20">
            <Clock className="w-3 h-3 text-amber-500 animate-pulse" />
            <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">等待回复中...</span>
          </div>
        )}
        {!isUser && message.bridgeStatus === 'completed' && (
          <div className="flex items-center gap-1 mt-1 ml-1">
            <svg className="w-3 h-3 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            <span className="text-[10px] text-green-500 font-medium">已获取回答</span>
          </div>
        )}
        {!isUser && message.bridgeStatus === 'failed' && (
          <div className="flex items-center gap-1 mt-1 ml-1">
            <svg className="w-3 h-3 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
            <span className="text-[10px] text-red-400">获取失败</span>
          </div>
        )}

        {/* Timestamp */}
        <p className="text-[10px] text-slate-400 mt-1 px-1">
          {formatTime(message.createdAt)}
        </p>
      </div>

      {/* User avatar */}
      {isUser && (
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center shrink-0 mt-1 shadow-sm">
          <User className="w-4 h-4 text-white" />
        </div>
      )}
    </div>
  );
}
