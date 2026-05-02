import React, { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import type { AgentId, AppDetection, AgentConfig } from '@/types';
import { AGENTS } from '@/constants/agents';
import { db, initPreferences } from '@/db';

interface AgentContextValue {
  currentAgentId: AgentId;
  setCurrentAgentId: (id: AgentId) => void;
  availableAgents: Record<AgentId, AgentConfig & { installed: boolean | null }>;
  appDetection: AppDetection;
  refreshAppStatus: () => Promise<void>;
  updateAppDetection: (detection: Partial<AppDetection>) => Promise<void>;
}

const AgentContext = createContext<AgentContextValue | null>(null);

/**
 * Default agent: DeepSeek if installed or unknown, Doubao if DeepSeek known-not-installed and Doubao available
 */
function selectDefaultAgent(preferred: AgentId, detection: AppDetection): AgentId {
  if (preferred === 'deepseek' && detection.deepseek === false && detection.doubao !== false) {
    return 'doubao';
  }
  if (preferred === 'doubao' && detection.doubao === false && detection.deepseek !== false) {
    return 'deepseek';
  }
  return preferred;
}

export function AgentProvider({ children }: { children: ReactNode }) {
  const [currentAgentId, setCurrentAgentIdState] = useState<AgentId>('deepseek');
  const [appDetection, setAppDetection] = useState<AppDetection>({
    deepseek: null,
    doubao: null,
  });

  const refreshAppStatus = useCallback(async () => {
    try {
      const prefs = await db.userPreferences.get(1);
      if (prefs?.appDetection) {
        setAppDetection(prefs.appDetection);
        if (prefs.defaultAgentId) {
          const agent = selectDefaultAgent(prefs.defaultAgentId, prefs.appDetection);
          setCurrentAgentIdState(agent);
        }
      }
    } catch {
      // DB not ready yet
    }
  }, []);

  useEffect(() => {
    initPreferences().then((prefs) => {
      setAppDetection(prefs.appDetection);
      const agentId = selectDefaultAgent(prefs.defaultAgentId, prefs.appDetection);
      setCurrentAgentIdState(agentId);
    });
  }, []);

  const setCurrentAgentId = useCallback((id: AgentId) => {
    setCurrentAgentIdState(id);
    db.userPreferences.update(1, { defaultAgentId: id }).catch(() => {});
  }, []);

  const updateAppDetection = useCallback(async (detection: Partial<AppDetection>) => {
    const prefs = await db.userPreferences.get(1);
    if (prefs) {
      const updated = { ...prefs.appDetection, ...detection };
      await db.userPreferences.update(1, { appDetection: updated });
      setAppDetection(updated);
    }
  }, []);

  const availableAgents = {
    deepseek: { ...AGENTS.deepseek, installed: appDetection.deepseek },
    doubao: { ...AGENTS.doubao, installed: appDetection.doubao },
  } as Record<AgentId, AgentConfig & { installed: boolean | null }>;

  return (
    <AgentContext.Provider
      value={{
        currentAgentId,
        setCurrentAgentId,
        availableAgents,
        appDetection,
        refreshAppStatus,
        updateAppDetection,
      }}
    >
      {children}
    </AgentContext.Provider>
  );
}

export function useAgentContext() {
  const ctx = useContext(AgentContext);
  if (!ctx) throw new Error('useAgentContext must be used within AgentProvider');
  return ctx;
}
