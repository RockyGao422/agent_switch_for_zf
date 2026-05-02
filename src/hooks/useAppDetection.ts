import { useCallback, useState, useEffect } from 'react';
import type { AppDetection, DetectedPackageInfo, AgentId } from '@/types';
import { AGENTS } from '@/constants/agents';
import { db, initPreferences } from '@/db';
import { getNativeBridge, isNativePlatform, type AgentInstallState } from '@/native/LocalAgentBridge';

export interface InstalledAgentInfo {
  agentId: AgentId;
  installed: boolean | null;
  packageName?: string;
  versionName?: string;
  versionCode?: number;
}

export function useAppDetection() {
  const [installedAgents, setInstalledAgents] = useState<InstalledAgentInfo[]>([]);

  // Initialize from stored preferences
  useEffect(() => {
    initPreferences().then((prefs) => {
      if (prefs.detectedPackages) {
        const infos: InstalledAgentInfo[] = [];
        for (const agentId of ['deepseek', 'doubao'] as AgentId[]) {
          const pkg = prefs.detectedPackages[agentId];
          infos.push({
            agentId,
            installed: pkg?.installed ?? null,
            packageName: pkg?.packageName,
            versionName: pkg?.versionName,
            versionCode: pkg?.versionCode,
          });
        }
        if (infos.length > 0) setInstalledAgents(infos);
      }
    });
  }, []);

  /**
   * Detect installed agents.
   * Uses native Capacitor bridge when available, otherwise falls back to web APIs.
   */
  const detectApps = useCallback(async (): Promise<InstalledAgentInfo[]> => {
    const bridge = getNativeBridge();

    if (bridge) {
      // Native detection via PackageManager
      const result = await bridge.detectInstalledAgents();
      const infos: InstalledAgentInfo[] = [];

      for (const agentId of ['deepseek', 'doubao'] as AgentId[]) {
        const state: AgentInstallState = result[agentId];
        const info: InstalledAgentInfo = { agentId, installed: null };

        if (state.installed === true) {
          info.installed = true;
          info.packageName = state.packageName;
          info.versionName = state.versionName;
          info.versionCode = state.versionCode;
        } else if (state.installed === false) {
          info.installed = false;
        }

        infos.push(info);
      }

      setInstalledAgents(infos);
      await persistDetection(infos);
      return infos;
    }

    // Web fallback: try getInstalledRelatedApps
    const infos = await detectViaWebApi();
    setInstalledAgents(infos);
    await persistDetection(infos);
    return infos;
  }, []);

  /**
   * Manually set install state for an agent.
   */
  const setAppInstalled = useCallback(
    async (agentId: AgentId, installed: boolean) => {
      const updated = installedAgents.map((a) =>
        a.agentId === agentId ? { ...a, installed } : a,
      );

      // Ensure the agent exists in the list
      if (!updated.find((a) => a.agentId === agentId)) {
        updated.push({ agentId, installed });
      }

      setInstalledAgents(updated);
      await persistDetection(updated);

      // Also update legacy appDetection field
      const prefs = await db.userPreferences.get(1);
      if (prefs) {
        await db.userPreferences.update(1, {
          appDetection: {
            deepseek: updated.find((a) => a.agentId === 'deepseek')?.installed ?? prefs.appDetection.deepseek,
            doubao: updated.find((a) => a.agentId === 'doubao')?.installed ?? prefs.appDetection.doubao,
          },
        });
      }
    },
    [installedAgents],
  );

  return { installedAgents, detectApps, setAppInstalled };
}

async function persistDetection(infos: InstalledAgentInfo[]) {
  const prefs = await db.userPreferences.get(1);
  if (!prefs) return;

  const detectedPackages: Record<string, DetectedPackageInfo> = { ...prefs.detectedPackages };
  for (const info of infos) {
    detectedPackages[info.agentId] = {
      installed: info.installed,
      packageName: info.packageName,
      versionName: info.versionName,
      versionCode: info.versionCode,
      lastCheckedAt: new Date(),
    };
  }

  // Update both old and new format
  await db.userPreferences.update(1, {
    detectedPackages: detectedPackages as any,
    appDetection: {
      deepseek: infos.find((a) => a.agentId === 'deepseek')?.installed ?? prefs.appDetection.deepseek,
      doubao: infos.find((a) => a.agentId === 'doubao')?.installed ?? prefs.appDetection.doubao,
    },
    lastDetectionAt: new Date(),
  });
}

async function detectViaWebApi(): Promise<InstalledAgentInfo[]> {
  const infos: InstalledAgentInfo[] = [];

  for (const agentId of ['deepseek', 'doubao'] as AgentId[]) {
    const config = AGENTS[agentId];
    let installed: boolean | null = null;

    if ('getInstalledRelatedApps' in navigator) {
      try {
        const relatedApps = await (
          navigator as any
        ).getInstalledRelatedApps?.();
        if (relatedApps) {
          for (const candidate of config.packageCandidates) {
            if (relatedApps.some((a: any) => a.id === candidate)) {
              installed = true;
              infos.push({ agentId, installed: true, packageName: candidate });
              break;
            }
          }
        }
      } catch { /* not supported */ }
    }

    if (installed === null) {
      infos.push({ agentId, installed: null });
    }
  }

  return infos;
}
