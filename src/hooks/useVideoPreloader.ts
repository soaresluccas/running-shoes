'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

interface VideoPreloaderState {
  progress: number; // 0 to 100
  isLoaded: boolean;
  videoBlobUrl: string | null;
  error: string | null;
}

interface UseVideoPreloaderOptions {
  videoSrc: string;
  fallbackTimeout?: number; // seconds before timeout fallback
}

export function useVideoPreloader({
  videoSrc,
  fallbackTimeout = 15,
}: UseVideoPreloaderOptions): VideoPreloaderState {
  const [state, setState] = useState<VideoPreloaderState>({
    progress: 0,
    isLoaded: false,
    videoBlobUrl: null,
    error: null,
  });

  const abortRef = useRef<AbortController | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchVideoAsBlob = useCallback(async () => {
    const abortController = new AbortController();
    abortRef.current = abortController;

    try {
      const response = await fetch(videoSrc, {
        signal: abortController.signal,
        cache: 'no-store',
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const contentLength = response.headers.get('Content-Length');
      const reader = response.body?.getReader();

      if (!contentLength || !reader) {
        // Cannot compute real progress — just wait for the whole blob
        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);
        setState({
          progress: 100,
          isLoaded: true,
          videoBlobUrl: blobUrl,
          error: null,
        });
        return;
      }

      const totalBytes = parseInt(contentLength, 10);
      let loadedBytes = 0;
      const chunks: BlobPart[] = [];

      // Read the stream chunk by chunk
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        chunks.push(value);
        loadedBytes += value.length;
        const percent = Math.min(
          Math.round((loadedBytes / totalBytes) * 100),
          99
        );
        setState((prev) => ({
          ...prev,
          progress: percent,
        }));
      }

      // Assemble the blob
      const blob = new Blob(chunks, { type: 'video/mp4' });
      const blobUrl = URL.createObjectURL(blob);

      // Small delay to let the video element process metadata
      setState({
        progress: 100,
        isLoaded: true,
        videoBlobUrl: blobUrl,
        error: null,
      });
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setState((prev) => ({
        ...prev,
        error:
          err instanceof Error ? err.message : 'Falha ao carregar o vídeo',
      }));
    }
  }, [videoSrc]);

  useEffect(() => {
    // Start fetching
    fetchVideoAsBlob();

    // Timeout fallback
    timeoutRef.current = setTimeout(() => {
      setState((prev) => {
        if (!prev.isLoaded) {
          // Fallback: release the scroll with poster only
          return {
            ...prev,
            error: 'Timeout ao carregar o vídeo',
            isLoaded: true, // force release
          };
        }
        return prev;
      });
    }, fallbackTimeout * 1000);

    return () => {
      abortRef.current?.abort();
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return state;
}
