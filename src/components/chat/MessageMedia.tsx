import { useState, useEffect, useRef } from 'react';
import type { MediaAttachment } from '@/types';
import { FileText, Mic, X, Play } from 'lucide-react';

interface Props {
  media: MediaAttachment;
  onRemove?: () => void;
}

export function MessageMedia({ media, onRemove }: Props) {
  const [viewerOpen, setViewerOpen] = useState(false);
  const objectUrlRef = useRef<string | null>(null);

  // Cleanup object URL on unmount
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  const getObjectUrl = () => {
    if (!objectUrlRef.current) {
      objectUrlRef.current = URL.createObjectURL(media.blob);
    }
    return objectUrlRef.current;
  };

  if (media.type === 'image') {
    return (
      <>
        <div className="relative inline-block group">
          {media.thumbnailUrl ? (
            <img
              src={media.thumbnailUrl}
              alt="附件图片"
              className="max-w-[200px] max-h-[200px] rounded-xl object-cover cursor-pointer border border-slate-200 dark:border-slate-700"
              onClick={() => setViewerOpen(true)}
            />
          ) : (
            <div
              className="w-[200px] h-[150px] rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
              onClick={() => setViewerOpen(true)}
            >
              <FileText className="w-6 h-6 text-slate-400" />
            </div>
          )}
          {onRemove && (
            <button
              onClick={onRemove}
              className="absolute -top-1.5 -right-1.5 p-0.5 rounded-full bg-white dark:bg-slate-700 shadow border border-slate-200 dark:border-slate-600 opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X className="w-3 h-3 text-slate-500" />
            </button>
          )}
        </div>

        {viewerOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
            onClick={() => setViewerOpen(false)}
          >
            <img
              src={media.thumbnailUrl || getObjectUrl()}
              alt="预览"
              className="max-w-full max-h-full rounded-lg"
            />
          </div>
        )}
      </>
    );
  }

  if (media.type === 'voice') {
    return (
      <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
        <button
          onClick={() => {
            const audio = new Audio(getObjectUrl());
            audio.play();
          }}
          className="p-1.5 rounded-full bg-primary-500 text-white"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
        </button>
        <div className="flex items-center gap-1">
          <Mic className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-xs text-slate-500">
            {media.duration ? `${media.duration}秒` : '语音'}
          </span>
        </div>
      </div>
    );
  }

  // File
  return (
    <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
      <FileText className="w-4 h-4 text-slate-400" />
      <div className="text-xs">
        <p className="text-slate-600 dark:text-slate-300 truncate max-w-[150px]">
          {media.fileName || '文件'}
        </p>
        <p className="text-slate-400">
          {(media.fileSize / 1024).toFixed(1)} KB
        </p>
      </div>
    </div>
  );
}
