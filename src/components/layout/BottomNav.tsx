import { NavLink } from 'react-router-dom';
import { MessageCircle, BarChart3, Settings } from 'lucide-react';

const navItems = [
  { to: '/chat', icon: MessageCircle, label: '对话' },
  { to: '/stats', icon: BarChart3, label: '统计' },
  { to: '/settings', icon: Settings, label: '设置' },
];

export function BottomNav() {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-16 glass border-t-0 safe-area-bottom">
      <div className="flex items-center justify-around h-full max-w-lg mx-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-1 px-5 py-1 rounded-2xl transition-all duration-200 ${
                isActive
                  ? 'text-primary-500'
                  : 'text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-400'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <div className="absolute inset-1 bg-primary-500/10 rounded-2xl" />
                )}
                <Icon className="w-5 h-5 relative z-10" strokeWidth={isActive ? 2.5 : 2} />
                <span className="text-[10px] font-medium relative z-10">{label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
