import type { Theme, ThemeMatch } from '@/types';
import { THEME_KEYWORD_MAP } from '@/constants/tags';

export function extractThemes(questions: string[]): ThemeMatch[] {
  const themeScores: Record<string, number> = {};

  for (const question of questions) {
    const lower = question.toLowerCase();
    for (const [theme, keywords] of Object.entries(THEME_KEYWORD_MAP)) {
      let score = 0;
      for (const keyword of keywords) {
        const lowerKeyword = keyword.toLowerCase();
        let pos = 0;
        while ((pos = lower.indexOf(lowerKeyword, pos)) !== -1) {
          score++;
          pos += lowerKeyword.length;
        }
      }
      if (score > 0) {
        themeScores[theme] = (themeScores[theme] || 0) + score;
      }
    }
  }

  return Object.entries(themeScores)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([theme, score]) => ({ theme: theme as Theme, score }));
}
