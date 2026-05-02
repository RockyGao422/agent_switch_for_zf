import { useCallback } from 'react';
import type { AppDetection } from '@/types';
import { db } from '@/db';
import { isAndroid } from '@/utils/platform';

export function useAppDetection() {
  const detectApps = useCallback(async (): Promise<AppDetection> => {
    const result: AppDetection = { deepseek: null, doubao: null };

    // Try getInstalledRelatedApps API
    if ('getInstalledRelatedApps' in navigator) {
      try {
        const relatedApps = await (
          navigator as Navigator & {
            getInstalledRelatedApps?: () => Promise<Array<{ id: string }>>;
          }
        ).getInstalledRelatedApps?.();
        if (relatedApps) {
          for (const app of relatedApps) {
            if (app.id === 'com.deepseek.chat') result.deepseek = true;
            if (app.id === 'com.lark.bot') result.doubao = true;
          }
        }
      } catch {
        // API not supported or failed
      }
    }

    // On Android, we can make an educated guess but can't reliably detect
    // Store the result and let users override in settings
    const prefs = await db.userPreferences.get(1);
    if (prefs) {
      await db.userPreferences.update(1, {
        appDetection: result,
        lastDetectionAt: new Date(),
      });
    }

    return result;
  }, []);

  const setAppInstalled = useCallback(
    async (agentId: 'deepseek' | 'doubao', installed: boolean) => {
      const prefs = await db.userPreferences.get(1);
      if (prefs) {
        const updated = { ...prefs.appDetection, [agentId]: installed };
        await db.userPreferences.update(1, { appDetection: updated });
      }
    },
    [],
  );

  return { detectApps, setAppInstalled };
}
