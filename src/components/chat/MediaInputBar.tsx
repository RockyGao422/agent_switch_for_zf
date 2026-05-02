import type { MediaAttachment } from '@/types';
import { useMediaUpload } from '@/hooks/useMediaUpload';
import { Image, Paperclip, Mic, Square } from 'lucide-react';

interface Props {
  onAttach: (attachments: MediaAttachment[]) => void;
  onError?: (message: string) => void;
}

export function MediaInputBar({ onAttach, onError }: Props) {
  const {
    isRecording,
    recordingDuration,
    handleImageUpload,
    handleFileUpload,
    startRecording,
    stopRecording,
  } = useMediaUpload({ onAttach, onError });

  return (
    <div className="flex items-center gap-1 px-4 pb-1">
      <button
        onClick={handleImageUpload}
        className="p-2 rounded-xl text-slate-400 hover:text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-all"
        aria-label="上传图片"
        title="上传图片"
      >
        <Image className="w-4 h-4" />
      </button>
      <button
        onClick={handleFileUpload}
        className="p-2 rounded-xl text-slate-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all"
        aria-label="上传文件"
        title="上传文件"
      >
        <Paperclip className="w-4 h-4" />
      </button>
      <div className="flex-1" />
      <button
        onClick={isRecording ? stopRecording : startRecording}
        className={`p-2 rounded-xl transition-all ${
          isRecording
            ? 'text-red-500 bg-red-50 dark:bg-red-900/20 animate-pulse shadow-sm shadow-red-500/20'
            : 'text-slate-400 hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20'
        }`}
        aria-label={isRecording ? '停止录音' : '语音输入'}
        title={isRecording ? '停止录音' : '语音输入'}
      >
        {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
      </button>
      {isRecording && (
        <span className="text-xs text-red-500 font-mono font-medium min-w-[2rem]">
          {recordingDuration}s
        </span>
      )}
    </div>
  );
}
