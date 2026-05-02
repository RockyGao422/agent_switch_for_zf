import type { AgentConfig } from '@/types';

export const AGENTS: Record<string, AgentConfig> = {
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    icon: 'Brain',
    color: 'deepseek',
    lightColor: '#E0F2FE',
    darkColor: '#0369A1',
    webUrl: import.meta.env.VITE_DEEPSEEK_WEB_URL || 'https://chat.deepseek.com/',
    deepLinkScheme: import.meta.env.VITE_DEEPSEEK_DEEP_LINK || 'deepseek://chat',
    packageName: import.meta.env.VITE_DEEPSEEK_PACKAGE || 'com.deepseek.chat',
    packageCandidates: ['com.deepseek.chat'],
    storeUrl: 'https://play.google.com/store/apps/details?id=com.deepseek.chat',
  },
  doubao: {
    id: 'doubao',
    name: '豆包',
    icon: 'MessageCircle',
    color: 'doubao',
    lightColor: '#FCE7F3',
    darkColor: '#BE185D',
    webUrl: import.meta.env.VITE_DOUBAO_WEB_URL || 'https://www.doubao.com/chat/',
    deepLinkScheme: import.meta.env.VITE_DOUBAO_DEEP_LINK || 'doubao://chat',
    // 豆包官方包名：国内版 com.larus.nova，部分渠道可能为 com.lark.bot
    packageName: import.meta.env.VITE_DOUBAO_PACKAGE || 'com.larus.nova',
    packageCandidates: ['com.larus.nova', 'com.lark.bot'],
    storeUrl: 'https://play.google.com/store/apps/datasafety?id=com.larus.nova',
  },
};
