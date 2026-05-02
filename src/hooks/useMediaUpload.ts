import { useState, useCallback, useRef } from 'react';
import type { MediaAttachment } from '@/types';

let mediaIdCounter = 0;

function generateId(): string {
  return `media_${Date.now()}_${++mediaIdCounter}`;
}

async function compressImage(file: File): Promise<{ blob: Blob; thumbnailUrl: string }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxWidth = 1200;
      let { width, height } = img;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      const thumbCanvas = document.createElement('canvas');
      const thumbSize = 150;
      const ratio = Math.min(thumbSize / img.width, thumbSize / img.height);
      thumbCanvas.width = Math.round(img.width * ratio);
      thumbCanvas.height = Math.round(img.height * ratio);
      const thumbCtx = thumbCanvas.getContext('2d');
      if (thumbCtx) {
        thumbCtx.drawImage(img, 0, 0, thumbCanvas.width, thumbCanvas.height);
      }

      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size === 0) {
            reject(new Error('Image compression produced empty result'));
            return;
          }
          resolve({
            blob,
            thumbnailUrl: thumbCtx ? thumbCanvas.toDataURL('image/jpeg', 0.6) : '',
          });
        },
        'image/jpeg',
        0.8,
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image file'));
    };

    img.src = objectUrl;
  });
}

interface UseMediaUploadOptions {
  onAttach: (attachments: MediaAttachment[]) => void;
  onError?: (message: string) => void;
}

export function useMediaUpload({ onAttach, onError }: UseMediaUploadOptions) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number>(0);

  const handleImageUpload = useCallback(async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = true;
    input.onchange = async () => {
      const files = Array.from(input.files || []);
      const attachments: MediaAttachment[] = [];
      for (const file of files) {
        try {
          const { blob, thumbnailUrl } = await compressImage(file);
          attachments.push({
            id: generateId(),
            type: 'image',
            mimeType: 'image/jpeg',
            fileName: file.name,
            fileSize: blob.size,
            blob,
            thumbnailUrl,
          });
        } catch {
          onError?.(`图片 "${file.name}" 加载失败，已跳过`);
        }
      }
      if (attachments.length > 0) onAttach(attachments);
    };
    input.click();
  }, [onAttach, onError]);

  const handleFileUpload = useCallback(async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '*/*';
    input.multiple = true;
    input.onchange = async () => {
      const files = Array.from(input.files || []);
      const maxSize = 50 * 1024 * 1024; // 50MB limit
      const attachments: MediaAttachment[] = [];
      for (const file of files) {
        if (file.size > maxSize) {
          onError?.(`文件 "${file.name}" 超过50MB限制，已跳过`);
          continue;
        }
        attachments.push({
          id: generateId(),
          type: 'file' as const,
          mimeType: file.type || 'application/octet-stream',
          fileName: file.name,
          fileSize: file.size,
          blob: file,
        });
      }
      if (attachments.length > 0) onAttach(attachments);
    };
    input.click();
  }, [onAttach, onError]);

  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm';

      if (!MediaRecorder.isTypeSupported(mimeType)) {
        onError?.('当前浏览器不支持录音功能');
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType });
        if (blob.size === 0) {
          onError?.('录音内容为空，请重试');
          return;
        }
        const attachment: MediaAttachment = {
          id: generateId(),
          type: 'voice',
          mimeType,
          fileSize: blob.size,
          blob,
          duration: recordingDuration,
        };
        onAttach([attachment]);
        stream.getTracks().forEach((t) => t.stop());
        setRecordingDuration(0);
      };

      mediaRecorder.onerror = () => {
        onError?.('录音失败，请重试');
        stream.getTracks().forEach((t) => t.stop());
        setIsRecording(false);
        clearInterval(timerRef.current);
      };

      mediaRecorder.start();
      setIsRecording(true);

      const startTime = Date.now();
      timerRef.current = window.setInterval(() => {
        setRecordingDuration(Math.floor((Date.now() - startTime) / 1000));
      }, 500);
    } catch {
      onError?.('无法访问麦克风，请检查浏览器权限设置');
    }
  }, [onAttach, onError, recordingDuration]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(timerRef.current);
    }
  }, []);

  return {
    isRecording,
    recordingDuration,
    handleImageUpload,
    handleFileUpload,
    startRecording,
    stopRecording,
  };
}
