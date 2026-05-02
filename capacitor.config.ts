import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.agentswitch.app',
  appName: 'Agent Switch',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
  plugins: {
    LocalAgentBridge: {
      // Plugin configuration — agent package names are defined in constants/agents.ts
    },
  },
  android: {
    allowMixedContent: true,
  },
};

export default config;
