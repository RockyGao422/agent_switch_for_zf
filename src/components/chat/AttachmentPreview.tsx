import type { MediaAttachment } from '@/types';
import { X, FileText, Mic, Image } from 'lucide-react';

interface Props {
  attachments: MediaAttachment[];
  onRemove: (id: string) => void;
}

export function AttachmentPreview({ attachments, onRemove }: Props) {
  if (attachments.length === 0) return null;

  return (
    <div className="px-4 py-2 animate-slide-up">
      <div className="flex items-center gap-1 mb-2">
        <span className="text-xs text-slate-400">
          已添加 {attachments.length} 个附件
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {attachments.map((att) => (
          <div
            key={att.id}
            className="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700"
          >
            {att.type === 'image' && att.thumbnailUrl ? (
              <div className="w-20 h-20 relative">
                <img
                  src={att.thumbnailUrl}
                  alt={att.fileName || '图片'}
                  className="w-full h-full object-cover"
                />
                <button
                  onClick={() => onRemove(att.id)}
                  className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-slate-800/70 text-white flex items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : att.type === 'voice' ? (
              <div className="w-20 h-20 flex flex-col items-center justify-center bg-purple-50 dark:bg-purple-900/20 gap-1">
                <Mic className="w-5 h-5 text-purple-400" />
                <span className="text-[10px] text-purple-500">
                  {att.duration ? `${att.duration}s` : ''}
                </span>
                <button
                  onClick={() => onRemove(att.id)}
                  className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-slate-800/70 text-white flex items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <div className="w-20 h-20 flex flex-col items-center justify-center bg-blue-50 dark:bg-blue-900/20 gap-1 p-1">
                {att.fileName?.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i) ? (
                  <Image className="w-5 h-5 text-blue-400" />
                ) : (
                  <FileText className="w-5 h-5 text-blue-400" />
                )}
                <span className="text-[9px] text-slate-500 dark:text-slate-400 text-center leading-tight line-clamp-2 break-all">
                  {att.fileName || '文件'}
                </span>
                <button
                  onClick={() => onRemove(att.id)}
                  className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-slate-800/70 text-white flex items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
