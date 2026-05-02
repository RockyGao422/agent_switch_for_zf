import React, { createContext, useContext, useReducer, useCallback, useEffect, type ReactNode } from 'react';
import { db, initPreferences } from '@/db';

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface AppState {
  sidebarOpen: boolean;
  theme: 'light' | 'dark';
  toasts: Toast[];
}

type AppAction =
  | { type: 'TOGGLE_SIDEBAR' }
  | { type: 'SET_SIDEBAR'; open: boolean }
  | { type: 'SET_THEME'; theme: 'light' | 'dark' }
  | { type: 'ADD_TOAST'; toast: Toast }
  | { type: 'REMOVE_TOAST'; id: number };

let nextToastId = 0;

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'TOGGLE_SIDEBAR':
      return { ...state, sidebarOpen: !state.sidebarOpen };
    case 'SET_SIDEBAR':
      return { ...state, sidebarOpen: action.open };
    case 'SET_THEME':
      return { ...state, theme: action.theme };
    case 'ADD_TOAST':
      return { ...state, toasts: [...state.toasts.slice(-4), action.toast] };
    case 'REMOVE_TOAST':
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.id) };
    default:
      return state;
  }
}

interface AppContextValue extends AppState {
  toggleSidebar: () => void;
  setSidebar: (open: boolean) => void;
  toggleTheme: () => void;
  toast: (message: string, type?: 'success' | 'error' | 'info') => void;
  removeToast: (id: number) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, {
    sidebarOpen: false,
    theme: 'light',
    toasts: [],
  });

  // Initialize theme from DB
  useEffect(() => {
    initPreferences().then((prefs) => {
      const savedTheme = prefs.theme;
      if (savedTheme && savedTheme !== state.theme) {
        dispatch({ type: 'SET_THEME', theme: savedTheme });
        document.documentElement.classList.toggle('dark', savedTheme === 'dark');
      }
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleSidebar = useCallback(() => dispatch({ type: 'TOGGLE_SIDEBAR' }), []);
  const setSidebar = useCallback((open: boolean) => dispatch({ type: 'SET_SIDEBAR', open }), []);

  const toggleTheme = useCallback(() => {
    const next = state.theme === 'light' ? 'dark' : 'light';
    dispatch({ type: 'SET_THEME', theme: next });
    document.documentElement.classList.toggle('dark', next === 'dark');
    // Persist to DB
    db.userPreferences.update(1, { theme: next }).catch(() => {});
  }, [state.theme]);

  const toast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'info') => {
      const id = ++nextToastId;
      dispatch({ type: 'ADD_TOAST', toast: { id, message, type } });
      // Use captured id for cleanup
      setTimeout(() => {
        dispatch({ type: 'REMOVE_TOAST', id });
      }, 3000);
    },
    [],
  );

  const removeToast = useCallback((id: number) => dispatch({ type: 'REMOVE_TOAST', id }), []);

  return (
    <AppContext.Provider
      value={{ ...state, toggleSidebar, setSidebar, toggleTheme, toast, removeToast }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within AppProvider');
  return ctx;
}
