import { useState, useCallback, useEffect, useRef } from 'react';
import type { Message, MediaAttachment, AgentId } from '@/types';
import { db } from '@/db';
import { incrementDailyStats } from '@/services/statsCalculator';

const PENDING_KEY = 'agent_switch_pending_bridge';

interface PendingBridge {
  messageId: number;
  conversationId: number;
  agentId: AgentId;
  questionText: string;
  timestamp: number;
}

export function useMessages(conversationId: number | null) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [savedPending, setSavedPending] = useState<PendingBridge | null>(null);

  const refreshMessages = useCallback(async () => {
    if (!conversationId) {
      setMessages([]);
      return;
    }
    setIsLoading(true);
    const msgs = await db.messages
      .where('conversationId')
      .equals(conversationId)
      .sortBy('createdAt');
    setMessages(msgs);
    setIsLoading(false);
  }, [conversationId]);

  // Restore pending bridge on mount
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(PENDING_KEY);
      if (stored) {
        setSavedPending(JSON.parse(stored));
      }
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    refreshMessages();
  }, [refreshMessages]);

  const addUserMessage = useCallback(
    async (content: string, agentId: AgentId, media?: MediaAttachment[]) => {
      if (!conversationId) return null;

      const msg: Message = {
        conversationId,
        agentId,
        role: 'user',
        content,
        media,
        createdAt: new Date(),
      };

      const msgId = await db.messages.add(msg);

      const conv = await db.conversations.get(conversationId);
      if (conv) {
        await db.conversations.update(conversationId, {
          title: conv.messageCount === 0 ? content.slice(0, 30) : conv.title,
          firstMessagePreview:
            conv.messageCount === 0 ? content.slice(0, 50) : conv.firstMessagePreview,
          messageCount: conv.messageCount + 1,
          updatedAt: new Date(),
        });
      }

      await incrementDailyStats(agentId, content);

      await refreshMessages();
      return msgId as number;
    },
    [conversationId, refreshMessages],
  );

  const createPendingAssistantMessage = useCallback(
    async (agentId: AgentId): Promise<number | null> => {
      if (!conversationId) return null;

      const msg: Message = {
        conversationId,
        agentId,
        role: 'assistant',
        content: '',
        bridgeStatus: 'pending',
        createdAt: new Date(),
      };

      const msgId = await db.messages.add(msg);

      // Persist pending state to sessionStorage
      const pending: PendingBridge = {
        messageId: msgId as number,
        conversationId,
        agentId,
        questionText: '',
        timestamp: Date.now(),
      };
      sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));

      await refreshMessages();
      return msgId as number;
    },
    [conversationId, refreshMessages],
  );

  const completeAssistantMessage = useCallback(
    async (content: string, bridgeStatus: 'completed' | 'failed' | 'manual') => {
      // Find the pending message — use sessionStorage or search DB
      let msgId: number | null = null;

      try {
        const stored = sessionStorage.getItem(PENDING_KEY);
        if (stored) {
          const pending: PendingBridge = JSON.parse(stored);
          msgId = pending.messageId;
        }
      } catch { /* ignore */ }

      // Fallback: find the most recent pending message in this conversation
      if (!msgId && conversationId) {
        const pendingMsg = await db.messages
          .where('[conversationId+createdAt]')
          .between([conversationId, new Date(0)], [conversationId, new Date()])
          .and((m) => m.role === 'assistant' && m.bridgeStatus === 'pending')
          .last();
        if (pendingMsg?.id) msgId = pendingMsg.id;
      }

      if (!msgId || !conversationId) return;

      await db.messages.update(msgId, {
        content,
        bridgeStatus,
      });

      const conv = await db.conversations.get(conversationId);
      if (conv) {
        await db.conversations.update(conversationId, {
          messageCount: conv.messageCount + 1,
          updatedAt: new Date(),
        });
      }

      sessionStorage.removeItem(PENDING_KEY);
      await refreshMessages();
    },
    [conversationId, refreshMessages],
  );

  // Expose for restoring bridge panel after refresh
  const getPendingBridge = useCallback((): PendingBridge | null => {
    try {
      const stored = sessionStorage.getItem(PENDING_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  }, []);

  return {
    messages,
    isLoading,
    savedPending,
    addUserMessage,
    createPendingAssistantMessage,
    completeAssistantMessage,
    getPendingBridge,
    refreshMessages,
  };
}
