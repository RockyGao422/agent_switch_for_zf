import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { MediaAttachment, AgentId } from '@/types';
import { useAgentContext } from '@/context/AgentContext';
import { useConversationContext } from '@/context/ConversationContext';
import { useAppContext } from '@/context/AppContext';
import { useMessages } from '@/hooks/useMessages';
import { ChatHeader } from '@/components/chat/ChatHeader';
import { MessageList } from '@/components/chat/MessageList';
import { ChatInput } from '@/components/chat/ChatInput';
import { MediaInputBar } from '@/components/chat/MediaInputBar';
import { AttachmentPreview } from '@/components/chat/AttachmentPreview';
import { BridgeActionPanel } from '@/components/chat/BridgeActionPanel';
import { Download, ExternalLink } from 'lucide-react';
import { AGENTS } from '@/constants/agents';
import { db } from '@/db';

export function ChatPage() {
  const { conversationId } = useParams<{ conversationId: string }>();
  const navigate = useNavigate();
  const { currentAgentId, appDetection } = useAgentContext();
  const {
    activeConversationId,
    createConversation,
    switchConversation,
    refreshConversations,
    isConversationReady,
  } = useConversationContext();
  const { toast } = useAppContext();
  const {
    messages,
    isLoading,
    getPendingBridge,
    addUserMessage,
    createPendingAssistantMessage,
    completeAssistantMessage,
  } = useMessages(activeConversationId || null);

  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [pendingAttachments, setPendingAttachments] = useState<MediaAttachment[]>([]);
  const [showBridge, setShowBridge] = useState(false);
  const [initialRouteHandled, setInitialRouteHandled] = useState(false);
  const bridgeAgentRef = useRef<AgentId>('deepseek');

  // Handle route param — validate then either load or create
  useEffect(() => {
    if (!isConversationReady || initialRouteHandled) return;

    async function handleRoute() {
      if (conversationId) {
        const id = parseInt(conversationId, 10);
        if (!isNaN(id)) {
          // Validate the conversation exists and is not archived
          const conv = await db.conversations.get(id);
          if (conv && !conv.isArchived) {
            switchConversation(id);
            setInitialRouteHandled(true);
            return;
          } else {
            // Invalid or archived — clear preference and redirect to /chat
            await db.userPreferences.update(1, { lastActiveConversationId: null });
            navigate('/chat', { replace: true });
            return;
          }
        }
      }

      // No valid conversationId in URL — use last active or create new
      if (!activeConversationId) {
        createConversation(currentAgentId);
      }
      setInitialRouteHandled(true);
    }

    handleRoute();
  }, [conversationId, isConversationReady]); // intentionally not depending on activeConversationId

  // Ensure a conversation always exists after initial handling
  useEffect(() => {
    if (!initialRouteHandled || !isConversationReady) return;
    if (!activeConversationId) {
      createConversation(currentAgentId);
    }
  }, [activeConversationId, initialRouteHandled, isConversationReady, currentAgentId, createConversation]);

  // Restore pending bridge after refresh
  useEffect(() => {
    if (!initialRouteHandled || !activeConversationId) return;

    const pending = getPendingBridge();
    if (
      pending &&
      pending.conversationId === activeConversationId &&
      pending.questionText
    ) {
      setPendingQuestion(pending.questionText);
      bridgeAgentRef.current = pending.agentId;
      setShowBridge(true);
    }
  }, [initialRouteHandled, activeConversationId, getPendingBridge]);

  const handleAttachMedia = useCallback((attachments: MediaAttachment[]) => {
    setPendingAttachments((prev) => [...prev, ...attachments]);
  }, []);

  const handleRemoveAttachment = useCallback((id: string) => {
    setPendingAttachments((prev) => prev.filter((a) => a.id !== id));
  }, []);

  const handleBridgeResponse = useCallback(
    async (text: string, status: 'completed' | 'failed' | 'manual') => {
      await completeAssistantMessage(text, status);
      setShowBridge(false);
      setPendingQuestion(null);
      await refreshConversations();
      if (status === 'completed' || status === 'manual') {
        toast('回答已保存', 'success');
      }
    },
    [completeAssistantMessage, refreshConversations, toast],
  );

  const handleSend = useCallback(
    async (text: string) => {
      if (!activeConversationId) return;

      await addUserMessage(
        text,
        currentAgentId,
        pendingAttachments.length > 0 ? pendingAttachments : undefined,
      );
      setPendingAttachments([]);

      // Create pending assistant message with bridge metadata
      await createPendingAssistantMessage(
        currentAgentId,
        text,
        'pending_user_send',
        undefined,
        undefined,
      );

      bridgeAgentRef.current = currentAgentId;
      setPendingQuestion(text);
      setShowBridge(true);
      await refreshConversations();
    },
    [
      activeConversationId,
      addUserMessage,
      currentAgentId,
      pendingAttachments,
      createPendingAssistantMessage,
      refreshConversations,
    ],
  );

  const agentInstalled = appDetection[currentAgentId];
  const showDownloadHint = agentInstalled !== true;

  return (
    <div className="flex flex-col h-full">
      <ChatHeader />

      {showDownloadHint && (
        <div className="mx-4 mt-3 p-4 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-900/20 dark:to-orange-900/20 border border-amber-200/60 dark:border-amber-700/40 shadow-sm">
          <p className="text-sm font-medium text-amber-800 dark:text-amber-200 mb-2">
            {agentInstalled === false
              ? `📱 未检测到 ${AGENTS[currentAgentId].name} 应用`
              : `📱 未确认 ${AGENTS[currentAgentId].name} 是否已安装`}
          </p>
          <p className="text-xs text-amber-600 dark:text-amber-400 mb-3">
            你可以通过浏览器访问 {AGENTS[currentAgentId].name} 网页版继续使用，也可在「设置」中标记安装状态
          </p>
          <div className="flex gap-2">
            <a
              href={AGENTS[currentAgentId].storeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 text-white text-xs font-medium hover:bg-amber-600 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              下载应用
            </a>
            <a
              href={AGENTS[currentAgentId].webUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 text-xs font-medium border border-amber-200 dark:border-amber-700 hover:bg-amber-50 dark:hover:bg-amber-900/30 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              网页版
            </a>
          </div>
        </div>
      )}

      <MessageList messages={messages} isLoading={isLoading} />

      {pendingAttachments.length > 0 && !showBridge && (
        <AttachmentPreview
          attachments={pendingAttachments}
          onRemove={handleRemoveAttachment}
        />
      )}

      {showBridge && pendingQuestion ? (
        <BridgeActionPanel
          agentId={bridgeAgentRef.current}
          questionText={pendingQuestion}
          onResponseReceived={handleBridgeResponse}
        />
      ) : (
        <>
          <MediaInputBar
            onAttach={handleAttachMedia}
            onError={(msg) => toast(msg, 'error')}
          />
          <ChatInput
            onSend={handleSend}
            placeholder={`输入你想问 ${AGENTS[currentAgentId].name} 的问题...`}
          />
        </>
      )}
    </div>
  );
}
