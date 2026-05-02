import type { AgentId, PersonalityTagRecord } from '@/types';
import { TAG_TEMPLATES, getGenericTag } from '@/constants/tags';
import { extractThemes } from './themeExtractor';

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return Math.abs(hash);
}

export function generateDailyTag(
  date: string,
  agentId: AgentId,
  questions: string[],
): Omit<PersonalityTagRecord, 'id' | 'createdAt'> | null {
  if (questions.length === 0) return null;

  const themes = extractThemes(questions);
  const seed = hashCode(date + agentId);
  const questionCount = questions.length;

  if (themes.length === 0) {
    const generic = getGenericTag(seed);
    return {
      date,
      agentId,
      tag: generic.tagName,
      explanation: generic.explanation,
      dominantTheme: 'general',
      questionCount,
    };
  }

  const dominantTheme = themes[0];
  const templates = TAG_TEMPLATES[dominantTheme.theme];
  const eligible = templates.filter((t) => t.minScore <= dominantTheme.score);

  const selected = eligible.length > 0
    ? eligible[seed % eligible.length]
    : getGenericTag(seed);

  return {
    date,
    agentId,
    tag: selected.tagName,
    explanation: selected.explanation,
    dominantTheme: dominantTheme.theme,
    questionCount,
  };
}
