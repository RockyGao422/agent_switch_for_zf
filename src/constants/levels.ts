import type { LevelInfo } from '@/types';

export interface LevelDef {
  level: number;
  name: string;
  color: string;
  icon: string;
  minDailyQuestions: number;
}

export const LEVELS: LevelDef[] = [
  { level: 0, name: '路人甲', color: '#9CA3AF', icon: 'User', minDailyQuestions: 0 },
  { level: 1, name: '好奇宝宝', color: '#34D399', icon: 'Baby', minDailyQuestions: 3 },
  { level: 2, name: '求知学徒', color: '#60A5FA', icon: 'BookOpen', minDailyQuestions: 6 },
  { level: 3, name: '青铜AI人', color: '#CD7F32', icon: 'Medal', minDailyQuestions: 11 },
  { level: 4, name: '白银AI人', color: '#C0C0C0', icon: 'Shield', minDailyQuestions: 21 },
  { level: 5, name: '黄金AI人', color: '#FFD700', icon: 'Crown', minDailyQuestions: 36 },
  { level: 6, name: '钻石AI人', color: '#06B6D4', icon: 'Gem', minDailyQuestions: 51 },
  { level: 7, name: '王者AI人', color: '#EF4444', icon: 'Swords', minDailyQuestions: 81 },
  { level: 8, name: '伪人', color: '#8B5CF6', icon: 'Zap', minDailyQuestions: 120 },
];

export const DEFAULT_LEVEL_INFO: LevelInfo = {
  level: 0,
  name: '路人甲',
  color: '#9CA3AF',
  icon: 'User',
  minDailyQuestions: 0,
  dailyAverage: 0,
  totalQuestions: 0,
  activeDays: 0,
  nextLevelName: '好奇宝宝',
  progress: 0,
};
