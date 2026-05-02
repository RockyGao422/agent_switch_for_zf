import type { AgentId, DailyStats, LevelInfo } from '@/types';
import { db } from '@/db';
import { LEVELS, DEFAULT_LEVEL_INFO } from '@/constants/levels';
import { todayStr, formatLocalDate } from '@/utils/date';

export async function incrementDailyStats(
  agentId: AgentId,
  questionText: string,
): Promise<void> {
  const today = todayStr();
  const existing = await db.dailyStats
    .where('[date+agentId]')
    .equals([today, agentId])
    .first();

  if (existing && existing.id) {
    await db.dailyStats.update(existing.id, {
      questionCount: existing.questionCount + 1,
      totalWords: existing.totalWords + questionText.length,
      lastQuestionAt: new Date(),
    });
  } else {
    // First question of the day — session counting is handled by incrementSessionCount
    await db.dailyStats.add({
      date: today,
      agentId,
      questionCount: 1,
      totalWords: questionText.length,
      sessionCount: 0,
      firstQuestionAt: new Date(),
      lastQuestionAt: new Date(),
    });
  }
}

export async function incrementSessionCount(
  agentId: AgentId,
): Promise<void> {
  const today = todayStr();
  const existing = await db.dailyStats
    .where('[date+agentId]')
    .equals([today, agentId])
    .first();

  if (existing && existing.id) {
    await db.dailyStats.update(existing.id, {
      sessionCount: (existing.sessionCount || 0) + 1,
    });
  } else {
    // First session of the day
    await db.dailyStats.add({
      date: today,
      agentId,
      questionCount: 0,
      totalWords: 0,
      sessionCount: 1,
      firstQuestionAt: new Date(),
      lastQuestionAt: new Date(),
    });
  }
}

export async function calculateLevel(): Promise<LevelInfo> {
  const allStats = await db.dailyStats.toArray();

  if (allStats.length === 0) return { ...DEFAULT_LEVEL_INFO };

  const totalQuestions = allStats.reduce((sum, s) => sum + s.questionCount, 0);
  // Deduplicate by natural day
  const uniqueDays = new Set(allStats.map((s) => s.date));
  const activeDays = uniqueDays.size;
  const dailyAverage = activeDays > 0 ? totalQuestions / activeDays : 0;

  let levelInfo: LevelInfo = { ...DEFAULT_LEVEL_INFO, dailyAverage, totalQuestions, activeDays };

  for (let i = LEVELS.length - 1; i >= 0; i--) {
    if (dailyAverage >= LEVELS[i].minDailyQuestions) {
      const currentLevel = LEVELS[i];
      const nextLevel = LEVELS[i + 1] || null;
      const progress = nextLevel
        ? (dailyAverage - currentLevel.minDailyQuestions) /
          (nextLevel.minDailyQuestions - currentLevel.minDailyQuestions)
        : 1;

      levelInfo = {
        level: currentLevel.level,
        name: currentLevel.name,
        color: currentLevel.color,
        icon: currentLevel.icon,
        minDailyQuestions: currentLevel.minDailyQuestions,
        dailyAverage,
        totalQuestions,
        activeDays,
        nextLevelName: nextLevel?.name || null,
        progress: Math.min(progress, 1),
      };
      break;
    }
  }

  return levelInfo;
}

export async function getHeatmapData(
  days: number,
  agentId?: AgentId,
): Promise<Map<string, number>> {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  const startDateStr = formatLocalDate(startDate);

  const allStats = await db.dailyStats.toArray();
  const heatmap = new Map<string, number>();

  for (const stat of allStats) {
    if (stat.date < startDateStr) continue;
    if (agentId && stat.agentId !== agentId) continue;
    heatmap.set(stat.date, (heatmap.get(stat.date) || 0) + stat.questionCount);
  }

  return heatmap;
}

export async function getPerAgentStats(
  days: number,
): Promise<{ deepseek: number; doubao: number }> {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  const startDateStr = formatLocalDate(startDate);

  const allStats = await db.dailyStats.toArray();

  const result = { deepseek: 0, doubao: 0 };
  for (const s of allStats) {
    if (s.date < startDateStr) continue;
    if (s.agentId === 'deepseek') result.deepseek += s.questionCount;
    else if (s.agentId === 'doubao') result.doubao += s.questionCount;
  }
  return result;
}

export async function getQuestionsForDateAndAgent(
  date: string,
  agentId: AgentId,
): Promise<string[]> {
  const dayStart = new Date(date + 'T00:00:00');
  const dayEnd = new Date(date + 'T23:59:59');

  const msgs = await db.messages
    .where('createdAt')
    .between(dayStart, dayEnd, true, true)
    .and((m) => m.role === 'user' && m.agentId === agentId)
    .toArray();

  return msgs.map((m) => m.content);
}
