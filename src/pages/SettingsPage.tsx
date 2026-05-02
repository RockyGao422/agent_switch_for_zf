import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAppContext } from '@/context/AppContext';
import { useAgentContext } from '@/context/AgentContext';
import { useAppDetection } from '@/hooks/useAppDetection';
import { db } from '@/db';
import { getStorageUsage, formatBytes } from '@/utils/storage';
import { isDebugMode } from '@/utils/platform';
import { AGENTS } from '@/constants/agents';
import {
  Sun, Moon, Download, Upload, Trash2, Smartphone, Monitor, Check, AlertTriangle, Database, ArrowLeft, Accessibility as AccessibilityIcon,
} from 'lucide-react';
import type { AgentId } from '@/types';
import { getNativeBridge, isNativePlatform } from '@/native/LocalAgentBridge';

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.readAsDataURL(blob);
  });
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const byteString = atob(base64.split(',')[1] || base64);
  const ab = new ArrayBuffer(byteString.length);
  const ia = new Uint8Array(ab);
  for (let i = 0; i < byteString.length; i++) {
    ia[i] = byteString.charCodeAt(i);
  }
  return new Blob([ab], { type: mimeType });
}


export function SettingsPage() {
  const { theme, toggleTheme, toast } = useAppContext();
  const { appDetection, currentAgentId, setCurrentAgentId, refreshAppStatus, updateAppDetection } = useAgentContext();
  const { detectApps } = useAppDetection();
  const [storage, setStorage] = useState({ used: 0, quota: 0, percent: 0 });
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [importData, setImportData] = useState<any>(null);
  const [showImportMode, setShowImportMode] = useState(false);
  const [accessibilityEnabled, setAccessibilityEnabled] = useState(false);

  useEffect(() => {
    if (isNativePlatform()) {
      const bridge = getNativeBridge();
      if (bridge) {
        bridge.getAccessibilityStatus().then((status) => {
          setAccessibilityEnabled(status.enabled);
        }).catch(() => {});
      }
    }
  }, []);

  const handleAccessibilityToggle = async () => {
    if (!accessibilityEnabled) {
      const bridge = getNativeBridge();
      if (bridge) {
        await bridge.requestAccessibilityPermission();
        // After user returns, re-check status
        setTimeout(async () => {
          const status = await bridge.getAccessibilityStatus();
          setAccessibilityEnabled(status.enabled);
        }, 2000);
      }
    } else {
      setAccessibilityEnabled(false);
      // Update preference
      await db.userPreferences.update(1, { accessibilityCaptureEnabled: false });
    }
  };

  useEffect(() => {
    getStorageUsage().then(setStorage);
  }, []);

  const handleDetect = async () => {
    await detectApps();
    await refreshAppStatus();
    toast('已重新检测应用安装状态');
  };

  const handleExport = async () => {
    const rawMessages = await db.messages.toArray();
    // Convert blob media to base64 for export
    const messages = await Promise.all(
      rawMessages.map(async (msg) => {
        if (msg.media && msg.media.length > 0) {
          const media = await Promise.all(
            msg.media.map(async (m) => {
              if (m.blob && m.blob.size > 0) {
                const base64 = await blobToBase64(m.blob);
                return { ...m, blobData: base64, blob: undefined as any, thumbnailUrl: m.thumbnailUrl };
              }
              return { ...m, blobData: null, blob: undefined as any };
            }),
          );
          return { ...msg, media };
        }
        return msg;
      }),
    );

    const data = {
      version: 2,
      conversations: await db.conversations.toArray(),
      messages,
      dailyStats: await db.dailyStats.toArray(),
      personalityTags: await db.personalityTags.toArray(),
      userPreferences: await db.userPreferences.get(1),
      exportedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agent-switch-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast('数据已导出');
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const data = JSON.parse(text);
        if (!data.version && !data.conversations) {
          toast('无效的备份文件', 'error');
          return;
        }
        setImportData(data);
        setShowImportMode(true);
      } catch {
        toast('导入失败，请检查文件格式', 'error');
      }
    };
    input.click();
  };

  const doImport = async (mode: 'merge' | 'replace') => {
    if (!importData) return;
    const data = importData;

    const restoreDates = (arr: any[], fields: string[]) =>
      arr.map((item: any) => {
        const restored = { ...item };
        for (const f of fields) {
          if (typeof restored[f] === 'string') restored[f] = new Date(restored[f]);
        }
        if (restored.media) {
          restored.media = restored.media.map((m: any) => {
            if (m.blobData) {
              const blob = base64ToBlob(m.blobData, m.mimeType);
              return { ...m, blob, blobData: undefined };
            }
            return m;
          });
        }
        return restored;
      });

    if (mode === 'replace') {
      await Promise.all([
        db.conversations.clear(),
        db.messages.clear(),
        db.dailyStats.clear(),
        db.personalityTags.clear(),
      ]);
    }

    if (data.conversations) {
      const convs = restoreDates(data.conversations, ['createdAt', 'updatedAt']);
      await db.conversations.bulkPut(convs);
    }
    if (data.messages) {
      const msgs = restoreDates(data.messages, ['createdAt']);
      await db.messages.bulkPut(msgs);
    }
    if (data.dailyStats) {
      const stats = restoreDates(data.dailyStats, ['firstQuestionAt', 'lastQuestionAt']);
      await db.dailyStats.bulkPut(stats);
    }
    if (data.personalityTags) {
      const tags = restoreDates(data.personalityTags, ['createdAt']);
      await db.personalityTags.bulkPut(tags);
    }
    if (data.userPreferences) {
      await db.userPreferences.put(data.userPreferences);
    }

    setShowImportMode(false);
    setImportData(null);
    toast(mode === 'replace' ? '数据已覆盖恢复，正在刷新...' : '数据已合并导入，正在刷新...', 'success');
    setTimeout(() => window.location.reload(), 1000);
  };

  const handleClearAll = async () => {
    await Promise.all([
      db.conversations.clear(),
      db.messages.clear(),
      db.dailyStats.clear(),
      db.personalityTags.clear(),
      db.userPreferences.update(1, { lastActiveConversationId: null }),
    ]);
    sessionStorage.removeItem('agent_switch_pending_bridge');
    setShowClearConfirm(false);
    toast('所有数据已清除');
    window.location.reload();
  };

  return (
    <div className="p-4 md:p-6 space-y-6 pb-20">
      <div className="flex items-center gap-3">
        <Link to="/chat" className="p-1.5 -ml-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" aria-label="返回对话">
          <ArrowLeft className="w-5 h-5 text-slate-500" />
        </Link>
        <h2 className="text-lg font-bold text-slate-800 dark:text-slate-200">设置</h2>
      </div>

      {/* Appearance */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">外观</h3>
        <div className="rounded-2xl glass-card divide-y divide-slate-100 dark:divide-slate-800">
          <button
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
          >
            <div className="flex items-center gap-3">
              {theme === 'dark' ? (
                <Moon className="w-5 h-5 text-indigo-500" />
              ) : (
                <Sun className="w-5 h-5 text-amber-500" />
              )}
              <span className="text-sm text-slate-700 dark:text-slate-300">主题模式</span>
            </div>
            <span className="text-sm text-slate-400">
              {theme === 'dark' ? '暗色' : '亮色'}
            </span>
          </button>
        </div>
      </section>

      {/* Agent settings */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">AI 助手设置</h3>
        <div className="rounded-2xl glass-card divide-y divide-slate-100 dark:divide-slate-800">
          <div className="px-4 py-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-slate-700 dark:text-slate-300">默认 Agent</span>
            </div>
            <div className="flex gap-2">
              {(Object.keys(AGENTS) as AgentId[]).map((agentId) => (
                <button
                  key={agentId}
                  onClick={() => setCurrentAgentId(agentId)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                    currentAgentId === agentId
                      ? 'bg-gradient-to-r from-primary-500 to-primary-600 text-white shadow-md'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {AGENTS[agentId].name}
                </button>
              ))}
            </div>
          </div>

          {(Object.keys(AGENTS) as AgentId[]).map((agentId) => (
            <div
              key={agentId}
              className="flex items-center justify-between px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
            >
              <div className="flex items-center gap-3">
                <Smartphone className="w-5 h-5 text-slate-400" />
                <div>
                  <span className="text-sm text-slate-700 dark:text-slate-300">
                    {AGENTS[agentId].name}
                  </span>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {appDetection[agentId] === true
                      ? '已安装'
                      : appDetection[agentId] === false
                      ? '未安装'
                      : '未知'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                {(['unknown', 'installed', 'not_installed'] as const).map((state) => {
                  const stateVal = state === 'installed' ? true : state === 'not_installed' ? false : null;
                  const isActive = appDetection[agentId] === stateVal;
                  return (
                    <button
                      key={state}
                      onClick={() => updateAppDetection({ [agentId]: stateVal })}
                      className={`px-2 py-1 rounded-md text-[10px] font-medium transition-all ${
                        isActive
                          ? state === 'installed'
                            ? 'bg-green-500 text-white shadow-sm'
                            : state === 'not_installed'
                            ? 'bg-red-500 text-white shadow-sm'
                            : 'bg-slate-500 text-white shadow-sm'
                          : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                      }`}
                    >
                      {state === 'installed' ? '已安装' : state === 'not_installed' ? '未安装' : '未知'}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <button
            onClick={handleDetect}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm text-primary-500 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
          >
            <Monitor className="w-4 h-4" />
            重新检测应用
          </button>
        </div>
      </section>

      {/* Accessibility Capture (experimental) */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          实验功能
        </h3>
        <div className="rounded-2xl glass-card divide-y divide-slate-100 dark:divide-slate-800">
          <div className="px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <AccessibilityIcon className="w-5 h-5 text-purple-500" />
                <div>
                  <span className="text-sm text-slate-700 dark:text-slate-300">
                    自动捕获回答（实验）
                  </span>
                  <p className="text-xs text-slate-400 mt-0.5 max-w-[240px]">
                    开启后，跳转到 DeepSeek/豆包提问时，可自动识别目标 App 屏幕上的回答文本并带回本 App 确认保存
                  </p>
                </div>
              </div>
              <button
                onClick={handleAccessibilityToggle}
                className={`relative w-11 h-6 rounded-full transition-colors ${
                  accessibilityEnabled
                    ? 'bg-purple-500'
                    : 'bg-slate-300 dark:bg-slate-600'
                }`}
              >
                <div
                  className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    accessibilityEnabled ? 'left-5' : 'left-0.5'
                  }`}
                />
              </button>
            </div>
            {accessibilityEnabled && (
              <div className="mt-3 p-3 rounded-xl bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800">
                <p className="text-xs text-purple-700 dark:text-purple-300 leading-relaxed">
                  本功能需要 Android 无障碍权限。开启后仅在你主动跳转到 DeepSeek/豆包提问后的短时间内读取目标 App 屏幕文字，不会长期监听其他应用，不会上传捕获内容。可随时关闭。
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Data management */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">数据管理</h3>
        <div className="rounded-2xl glass-card divide-y divide-slate-100 dark:divide-slate-800">
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
              <Database className="w-5 h-5 text-slate-400" />
              <span className="text-sm text-slate-700 dark:text-slate-300">存储空间</span>
            </div>
            <span className="text-sm text-slate-400">
              {formatBytes(storage.used)} / {formatBytes(storage.quota)}
              {storage.percent > 80 && (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 inline ml-1" />
              )}
            </span>
          </div>
          <button
            onClick={handleExport}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
          >
            <Download className="w-5 h-5 text-green-500" />
            导出数据
          </button>
          <button
            onClick={handleImport}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
          >
            <Upload className="w-5 h-5 text-blue-500" />
            导入数据
          </button>
          <button
            onClick={() => setShowClearConfirm(true)}
            className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
          >
            <Trash2 className="w-5 h-5" />
            清除所有数据
          </button>
        </div>
      </section>

      {/* Clear data confirmation */}
      {showClearConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-500" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
                  确认清除
                </h3>
                <p className="text-sm text-slate-500">此操作不可撤销</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
              将删除所有对话记录、统计数据和个人化标签。建议先导出数据备份。
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowClearConfirm(false)}
                className="flex-1 py-2.5 rounded-xl text-sm font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                取消
              </button>
              <button
                onClick={handleClearAll}
                className="flex-1 py-2.5 rounded-xl text-sm font-medium bg-red-500 text-white hover:bg-red-600 transition-colors"
              >
                确认清除
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import mode selection */}
      {showImportMode && importData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <Upload className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-800 dark:text-slate-200">
                  选择导入方式
                </h3>
                <p className="text-sm text-slate-500">
                  备份版本: {importData.version || '未知'} ·
                  {importData.conversations?.length || 0} 个会话
                </p>
              </div>
            </div>
            <div className="space-y-2 mb-6">
              <button
                onClick={() => doImport('merge')}
                className="w-full text-left p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  合并导入
                </span>
                <p className="text-xs text-slate-400 mt-0.5">
                  保留现有数据，将备份中的记录合并进来（重复ID会更新）
                </p>
              </button>
              <button
                onClick={() => doImport('replace')}
                className="w-full text-left p-3 rounded-xl border border-amber-200 dark:border-amber-800 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors"
              >
                <span className="text-sm font-semibold text-amber-600 dark:text-amber-400">
                  覆盖恢复
                </span>
                <p className="text-xs text-slate-400 mt-0.5">
                  先清除本地所有数据，再用备份完全恢复（不可撤销）
                </p>
              </button>
            </div>
            <button
              onClick={() => { setShowImportMode(false); setImportData(null); }}
              className="w-full py-2.5 rounded-xl text-sm font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
            >
              取消
            </button>
          </div>
        </div>
      )}

      {/* About */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">关于</h3>
        <div className="rounded-2xl glass-card px-4 py-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-700 dark:text-slate-300">版本</span>
            <span className="text-sm text-slate-400">1.0.0</span>
          </div>
          {isDebugMode() && (
            <div className="flex items-center justify-between mt-2">
              <span className="text-sm text-amber-600">调试模式</span>
              <Check className="w-4 h-4 text-amber-500" />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
