import Dexie, { type Table } from 'dexie';
import type { Conversation, Message, DailyStats, UserPreferences, PersonalityTagRecord } from '@/types';

class AgentSwitchDB extends Dexie {
  conversations!: Table<Conversation, number>;
  messages!: Table<Message, number>;
  dailyStats!: Table<DailyStats, number>;
  userPreferences!: Table<UserPreferences, number>;
  personalityTags!: Table<PersonalityTagRecord, number>;

  constructor() {
    super('AgentSwitchDB');

    this.version(2).stores({
      conversations: '++id, agentId, updatedAt, isArchived, [agentId+updatedAt]',
      messages: '++id, conversationId, agentId, role, createdAt, [conversationId+createdAt], [agentId+createdAt]',
      dailyStats: '++id, date, agentId, [date+agentId]',
      userPreferences: '++id',
      personalityTags: '++id, date, agentId, [date+agentId]',
    }).upgrade((tx) => {
      // Migrate isArchived from boolean to 0/1
      return tx.table('conversations').toCollection().modify((conv) => {
        if (typeof conv.isArchived === 'boolean') {
          conv.isArchived = conv.isArchived ? 1 : 0;
        } else if (conv.isArchived === undefined || conv.isArchived === null) {
          conv.isArchived = 0;
        }
      }).then(() => {
        // Add agentId to existing messages (derive from parent conversation)
        return tx.table('messages').toCollection().modify(async (msg) => {
          if (!msg.agentId) {
            const conv = await tx.table('conversations').get(msg.conversationId);
            msg.agentId = conv?.agentId || 'deepseek';
          }
        });
      });
    });
  }
}

export const db = new AgentSwitchDB();

export async function initPreferences(): Promise<UserPreferences> {
  let prefs = await db.userPreferences.get(1);
  if (!prefs) {
    prefs = {
      id: 1,
      defaultAgentId: 'deepseek',
      appDetection: { deepseek: null, doubao: null },
      theme: 'light',
      onboardingCompleted: false,
      lastActiveConversationId: null,
    };
    await db.userPreferences.add(prefs);
  }

  // Validate lastActiveConversationId still exists
  if (prefs.lastActiveConversationId) {
    const exists = await db.conversations.get(prefs.lastActiveConversationId);
    if (!exists) {
      await db.userPreferences.update(1, { lastActiveConversationId: null });
      prefs.lastActiveConversationId = null;
    }
  }

  return prefs;
}
