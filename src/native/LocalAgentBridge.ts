/**
 * Capacitor Native Bridge — LocalAgentBridge
 *
 * Exposes native Android capabilities for agent detection,
 * Intent-based sharing, and accessibility-based answer capture.
 * Falls back gracefully to web-only clipboard/open flow when
 * running outside the Capacitor Android runtime.
 */

export type AgentInstallState =
  | { installed: true; packageName: string; versionName?: string; versionCode?: number }
  | { installed: false; packageNameCandidates: string[] }
  | { installed: null; reason: 'not_supported' | 'permission_limited' | 'unknown' };

export interface NativeAttachment {
  uri: string;
  mimeType: string;
  fileName?: string;
}

export type BridgeLaunchResult =
  | { status: 'shared_to_agent'; method: 'share_intent' }
  | { status: 'opened_with_clipboard'; method: 'clipboard_open' }
  | { status: 'not_installed'; message: string }
  | { status: 'unsupported'; reason: string }
  | { status: 'error'; message: string };

export type BridgeSendMode = 'share' | 'clipboard_open';

export interface CaptureSession {
  sessionId: string;
  agentId: 'deepseek' | 'doubao';
  packageName: string;
  conversationId: number;
  pendingMessageId: number;
  questionText: string;
  startedAt: number;
  expiresAt: number;
}

export interface CapturedResponse {
  sessionId: string;
  candidateText: string;
  confidence: 'high' | 'medium' | 'low';
  capturedAt: number;
}

export interface AccessibilityStatus {
  enabled: boolean;
  serviceRunning: boolean;
  canRequest: boolean;
}

export interface LocalAgentBridgePlugin {
  // Agent detection
  detectInstalledAgents(): Promise<{
    deepseek: AgentInstallState;
    doubao: AgentInstallState;
  }>;

  // Check sharing capability
  canShareToAgent(input: {
    agentId: 'deepseek' | 'doubao';
    mimeType: string;
  }): Promise<{ supported: boolean; reason?: string }>;

  // Send question via share intent or clipboard+open
  sendQuestionToAgent(input: {
    agentId: 'deepseek' | 'doubao';
    text: string;
    attachments?: NativeAttachment[];
    mode: BridgeSendMode;
  }): Promise<BridgeLaunchResult>;

  // Open agent without sending text
  openAgent(input: {
    agentId: 'deepseek' | 'doubao';
  }): Promise<BridgeLaunchResult>;

  // Accessibility capture (opt-in)
  startCaptureSession(input: CaptureSession): Promise<{ started: boolean; error?: string }>;
  stopCaptureSession(input: { sessionId: string }): Promise<{ stopped: boolean }>;
  getAccessibilityStatus(): Promise<AccessibilityStatus>;
  requestAccessibilityPermission(): Promise<{ granted: boolean }>;

  // Listen for captured responses (event-based)
  addListener(
    eventName: 'capturedResponse',
    listenerFunc: (response: CapturedResponse) => void,
  ): Promise<{ remove: () => void }>;
}

/**
 * Check if we're running in Capacitor native runtime
 */
export function isNativePlatform(): boolean {
  try {
    return !!(window as any).Capacitor?.isNativePlatform?.();
  } catch {
    return false;
  }
}

/**
 * Get the native bridge if available, otherwise return null.
 * In web-only mode, we fall back to clipboard + window.open.
 */
export function getNativeBridge(): LocalAgentBridgePlugin | null {
  try {
    const bridge = (window as any).Capacitor?.Plugins?.LocalAgentBridge;
    if (bridge && isNativePlatform()) {
      return bridge as LocalAgentBridgePlugin;
    }
  } catch {
    // Not in Capacitor runtime
  }
  return null;
}
