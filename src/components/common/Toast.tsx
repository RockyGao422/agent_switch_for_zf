import { useEffect } from 'react';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';

interface ToastProps {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
  onRemove: (id: number) => void;
}

const icons = { success: CheckCircle, error: AlertCircle, info: Info };

const colors = {
  success: 'border-green-200 dark:border-green-800 bg-white/90 dark:bg-slate-900/90 text-green-700 dark:text-green-300',
  error: 'border-red-200 dark:border-red-800 bg-white/90 dark:bg-slate-900/90 text-red-600 dark:text-red-300',
  info: 'border-blue-200 dark:border-blue-800 bg-white/90 dark:bg-slate-900/90 text-blue-600 dark:text-blue-300',
};

export function Toast({ id, message, type, onRemove }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(() => onRemove(id), 3000);
    return () => clearTimeout(timer);
  }, [id, onRemove]);

  const Icon = icons[type];

  return (
    <div
      className={`toast-enter pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl border backdrop-blur-xl shadow-xl ${colors[type]}`}
      role="alert"
    >
      <Icon className="w-4 h-4 shrink-0" />
      <span className="text-sm flex-1 font-medium">{message}</span>
      <button
        onClick={() => onRemove(id)}
        className="shrink-0 p-0.5 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function ToastContainer({ children }: { children: React.ReactNode }) {
  return (
    <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 w-[92vw] max-w-sm pointer-events-none">
      {children}
    </div>
  );
}
