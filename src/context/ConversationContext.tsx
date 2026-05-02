import React, { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import type { Conversation, AgentId } from '@/types';
import { db, initPreferences } from '@/db';
import { incrementSessionCount } from '@/services/statsCalculator';

interface ConversationContextValue {
  conversations: Conversation[];
  activeConversationId: number | null;
  activeConversation: Conversation | null;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  createConversation: (agentId: AgentId) => Promise<number>;
  switchConversation: (id: number) => void;
  deleteConversation: (id: number) => Promise<void>;
  archiveConversation: (id: number) => Promise<void>;
  refreshConversations: () => Promise<void>;
  isConversationReady: boolean;
}

const ConversationContext = createContext<ConversationContextValue | null>(null);

export function ConversationProvider({ children }: { children: ReactNode }) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isReady, setIsReady] = useState(false);

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) || null;

  const refreshConversations = useCallback(async () => {
    const all = await db.conversations
      .where('isArchived')
      .equals(0)
      .reverse()
      .sortBy('updatedAt');
    setConversations(all);
  }, []);

  useEffect(() => {
    async function init() {
      await refreshConversations();
      const prefs = await initPreferences();

      if (prefs.lastActiveConversationId) {
        // Validate the conversation exists AND is not archived before setting
        const conv = await db.conversations.get(prefs.lastActiveConversationId);
        if (conv && !conv.isArchived) {
          setActiveConversationId(prefs.lastActiveConversationId);
        } else {
          await db.userPreferences.update(1, { lastActiveConversationId: null });
        }
      }

      // Only mark ready AFTER all async validation is complete
      setIsReady(true);
    }

    init();
  }, [refreshConversations]);

  const createConversation = useCallback(
    async (agentId: AgentId): Promise<number> => {
      const now = new Date();
      const conv: Conversation = {
        agentId,
        title: '新对话',
        createdAt: now,
        updatedAt: now,
        messageCount: 0,
        firstMessagePreview: '',
        isArchived: 0,
      };
      const id = await db.conversations.add(conv);
      setActiveConversationId(id as number);
      await db.userPreferences.update(1, { lastActiveConversationId: id as number });
      // Track session count
      await incrementSessionCount(agentId);
      await refreshConversations();
      return id as number;
    },
    [refreshConversations],
  );

  const switchConversation = useCallback(
    async (id: number) => {
      setActiveConversationId(id);
      await db.userPreferences.update(1, { lastActiveConversationId: id });
    },
    [],
  );

  const deleteConversation = useCallback(
    async (id: number) => {
      await db.messages.where('conversationId').equals(id).delete();
      await db.conversations.delete(id);
      if (activeConversationId === id) {
        setActiveConversationId(null);
        await db.userPreferences.update(1, { lastActiveConversationId: null });
      }
      await refreshConversations();
    },
    [activeConversationId, refreshConversations],
  );

  const archiveConversation = useCallback(
    async (id: number) => {
      await db.conversations.update(id, { isArchived: 1 });
      if (activeConversationId === id) {
        setActiveConversationId(null);
        await db.userPreferences.update(1, { lastActiveConversationId: null });
      }
      await refreshConversations();
    },
    [activeConversationId, refreshConversations],
  );

  return (
    <ConversationContext.Provider
      value={{
        conversations,
        activeConversationId,
        activeConversation,
        searchQuery,
        setSearchQuery,
        createConversation,
        switchConversation,
        deleteConversation,
        archiveConversation,
        refreshConversations,
        isConversationReady: isReady,
      }}
    >
      {children}
    </ConversationContext.Provider>
  );
}

export function useConversationContext() {
  const ctx = useContext(ConversationContext);
  if (!ctx) throw new Error('useConversationContext must be used within ConversationProvider');
  return ctx;
}
