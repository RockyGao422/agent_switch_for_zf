import { useEffect, useRef } from 'react';
import type { Message } from '@/types';
import { MessageBubble } from './MessageBubble';
import { EmptyState } from '@/components/common/EmptyState';
import { MessageSkeleton } from '@/components/common/Skeleton';
import { MessageSquare } from 'lucide-react';
import { useAgentContext } from '@/context/AgentContext';
import { AGENTS } from '@/constants/agents';

interface Props {
  messages: Message[];
  isLoading: boolean;
}

export function MessageList({ messages, isLoading }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const { currentAgentId } = useAgentContext();
  const agent = AGENTS[currentAgentId];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (isLoading) {
    return <MessageSkeleton />;
  }

  if (messages.length === 0) {
    return (
      <EmptyState
        icon={MessageSquare}
        title="开始对话"
        description={`在下方输入你想问 ${agent.name} 的问题，我会帮你桥接到 ${agent.name} 应用。`}
      />
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4">
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
