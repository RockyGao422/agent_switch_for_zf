export async function getStorageUsage(): Promise<{ used: number; quota: number; percent: number }> {
  try {
    const estimate = await navigator.storage?.estimate();
    const used = estimate?.usage || 0;
    const quota = estimate?.quota || 0;
    return {
      used,
      quota,
      percent: quota > 0 ? (used / quota) * 100 : 0,
    };
  } catch {
    return { used: 0, quota: 0, percent: 0 };
  }
}

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}
