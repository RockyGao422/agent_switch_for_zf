import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { BottomNav } from './BottomNav';
import { Sidebar } from '@/components/sidebar/Sidebar';
import { useAppContext } from '@/context/AppContext';
import { ToastContainer, Toast } from '@/components/common/Toast';

export function AppShell() {
  const { sidebarOpen, setSidebar, toasts, removeToast } = useAppContext();

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-gradient-to-br from-slate-50 via-white to-slate-100 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Sidebar overlay on mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm md:hidden animate-fade-in"
          onClick={() => setSidebar(false)}
        />
      )}

      {/* Sidebar */}
      <Sidebar />

      {/* Main content */}
      <div className="flex flex-col flex-1 min-w-0">
        <Header />
        <main className="flex-1 overflow-y-auto pb-20 md:pb-0">
          <Outlet />
        </main>
      </div>

      {/* Bottom nav (mobile) */}
      <BottomNav />

      {/* Toasts */}
      <ToastContainer>
        {toasts.map((t) => (
          <Toast key={t.id} id={t.id} message={t.message} type={t.type} onRemove={removeToast} />
        ))}
      </ToastContainer>
    </div>
  );
}
