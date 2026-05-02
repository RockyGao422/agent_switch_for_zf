import type { Conversation } from '@/types';
import { ConversationItem } from './ConversationItem';

interface Props {
  conversations: Conversation[];
}

export function ConversationList({ conversations }: Props) {
  return (
    <div className="divide-y divide-slate-100 dark:divide-slate-800">
      {conversations.map((conv) => (
        <ConversationItem key={conv.id} conversation={conv} />
      ))}
    </div>
  );
}
