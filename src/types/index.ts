export type AgentId = 'deepseek' | 'doubao';

export interface Conversation {
  id?: number;
  agentId: AgentId;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  messageCount: number;
  firstMessagePreview: string;
  isArchived: number; // 0 = active, 1 = archived (IndexedDB boolean index compatibility)
}

export interface MediaAttachment {
  id: string;
  type: 'image' | 'file' | 'voice';
  mimeType: string;
  fileName?: string;
  fileSize: number;
  blob: Blob;
  thumbnailUrl?: string;
  duration?: number;
}

export type BridgeStatus = 'pending' | 'completed' | 'failed' | 'manual';

export interface Message {
  id?: number;
  conversationId: number;
  agentId: AgentId;
  role: 'user' | 'assistant';
  content: string;
  media?: MediaAttachment[];
  bridgeStatus?: BridgeStatus;
  createdAt: Date;
}

export interface DailyStats {
  id?: number;
  date: string;
  agentId: AgentId;
  questionCount: number;
  totalWords: number;
  sessionCount: number;
  firstQuestionAt: Date;
  lastQuestionAt: Date;
}

export interface PersonalityTagRecord {
  id?: number;
  date: string;
  agentId: AgentId;
  tag: string;
  explanation: string;
  dominantTheme: string;
  questionCount: number;
  createdAt: Date;
}

export interface AppDetection {
  deepseek: boolean | null;
  doubao: boolean | null;
}

export interface UserPreferences {
  id?: number;
  defaultAgentId: AgentId;
  appDetection: AppDetection;
  theme: 'light' | 'dark';
  onboardingCompleted: boolean;
  lastActiveConversationId: number | null;
  lastDetectionAt?: Date | null;
}

export interface LevelInfo {
  level: number;
  name: string;
  color: string;
  icon: string;
  minDailyQuestions: number;
  dailyAverage: number;
  totalQuestions: number;
  activeDays: number;
  nextLevelName: string | null;
  progress: number;
}

export interface AgentConfig {
  id: AgentId;
  name: string;
  icon: string;
  color: string;
  lightColor: string;
  darkColor: string;
  webUrl: string;
  deepLinkScheme: string;
  packageName: string;
  storeUrl: string;
}

export type Theme = 'coding' | 'study' | 'work' | 'writing' | 'life' | 'entertainment' | 'relationship' | 'creative' | 'philosophy' | 'finance' | 'health';

export interface TagTemplate {
  tagName: string;
  explanation: string;
  minScore: number;
}

export interface ThemeMatch {
  theme: Theme;
  score: number;
}
