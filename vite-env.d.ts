/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_DEBUG_MODE: string;
  readonly VITE_DEEPSEEK_DEEP_LINK: string;
  readonly VITE_DOUBAO_DEEP_LINK: string;
  readonly VITE_DEEPSEEK_WEB_URL: string;
  readonly VITE_DOUBAO_WEB_URL: string;
  readonly VITE_DEEPSEEK_PACKAGE: string;
  readonly VITE_DOUBAO_PACKAGE: string;
}

declare module 'virtual:pwa-register' {
  export function registerSW(options?: {
    onNeedRefresh?: () => void;
    onOfflineReady?: () => void;
    onRegistered?: (registration: ServiceWorkerRegistration | undefined) => void;
    onRegisterError?: (error: Error) => void;
  }): (reloadPage?: boolean) => Promise<void>;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
