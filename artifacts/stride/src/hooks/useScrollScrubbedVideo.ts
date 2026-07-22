import { useEffect, useRef } from 'react';

const TOTAL_FRAMES = 151;   // actual video frames (indices 0 – 150)
const GRACE_FRAMES = 40;    // extra scroll steps to hold content after last video frame
const VIRTUAL_TOTAL = TOTAL_FRAMES + GRACE_FRAMES; // 191 (indices 0 – 190)

// How many deltaY pixels count as one frame advance.
// A standard mouse-wheel notch produces deltaY ≈ 100–120 px.
// Trackpad swipes produce smaller increments that accumulate up to this threshold.
const FRAME_DELTA_THRESHOLD = 100;

interface UseScrollScrubbedVideoOptions {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  containerRef: React.RefObject<HTMLDivElement | null>;
  pinnedRef: React.RefObject<HTMLDivElement | null>;
  onReachEnd?: () => void;
  onLeaveBack?: () => void;
}

export function useScrollScrubbedVideo({
  videoRef,
  containerRef,
  pinnedRef,
  onReachEnd,
  onLeaveBack,
}: UseScrollScrubbedVideoOptions) {
  // virtualFrame tracks position through both the video zone (0-150)
  // and the grace zone (151-190).
  const virtualFrameRef = useRef(0);
  const accumulatedDeltaRef = useRef(0);
  const hasReachedEndRef = useRef(false);

  useEffect(() => {
    const video = videoRef.current;
    const container = containerRef.current;
    const pinned = pinnedRef.current;

    if (!video || !container || !pinned) return;

    // Reduced-motion: autoplay loop, no scrub.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      video.muted = true;
      video.playsInline = true;
      video.loop = true;
      video.play().catch(() => {});
      return;
    }

    video.muted = true;
    video.playsInline = true;
    video.loop = false;
    video.currentTime = 0;
    virtualFrameRef.current = 0;
    hasReachedEndRef.current = false;

    // ── Sticky pin via CSS ─────────────────────────────────────────────────
    // The container (100 vh + spacer) provides the scroll distance.
    pinned.style.position = 'sticky';
    pinned.style.top = '0';

    // ── Helpers ────────────────────────────────────────────────────────────

    // Seek the video using the virtual frame clamped to the actual frame range.
    const seekVideo = (vf: number) => {
      const duration = video.duration;
      if (!duration || isNaN(duration)) return;
      const videoFrame = Math.min(vf, TOTAL_FRAMES - 1);
      video.currentTime = (videoFrame / (TOTAL_FRAMES - 1)) * duration;
    };

    // Distribute the full effective scroll range over VIRTUAL_TOTAL − 1 steps,
    // so the sticky releases naturally after the grace zone is exhausted.
    const getScrollPerFrame = () => {
      const effectiveRange = container.offsetHeight - window.innerHeight;
      return effectiveRange / (VIRTUAL_TOTAL - 1);
    };

    // Sticky is active when the container spans the viewport.
    const isSticky = () => {
      const rect = container.getBoundingClientRect();
      return rect.top <= 0 && rect.bottom >= window.innerHeight;
    };

    // ── Wheel handler ───────────────────────────────────────────────────────
    const onWheel = (e: WheelEvent) => {
      if (!isSticky()) return;

      const vf = virtualFrameRef.current;
      const goingDown = e.deltaY > 0;
      const goingUp = e.deltaY < 0;

      // At boundaries, release control so the page can scroll freely.
      if (goingDown && vf >= VIRTUAL_TOTAL - 1) return;
      if (goingUp && vf <= 0) return;

      e.preventDefault();

      accumulatedDeltaRef.current += e.deltaY;

      const framesAdvanced = Math.floor(
        Math.abs(accumulatedDeltaRef.current) / FRAME_DELTA_THRESHOLD
      );
      if (framesAdvanced === 0) return;

      const direction = accumulatedDeltaRef.current > 0 ? 1 : -1;
      accumulatedDeltaRef.current -= framesAdvanced * direction * FRAME_DELTA_THRESHOLD;

      const newVF = vf + framesAdvanced * direction;
      const spf = getScrollPerFrame();
      const wasAtEnd = hasReachedEndRef.current;

      if (newVF >= VIRTUAL_TOTAL) {
        // Clamp to max; scroll remaining distance so sticky releases.
        window.scrollBy({ top: (VIRTUAL_TOTAL - 1 - vf) * spf });
        virtualFrameRef.current = VIRTUAL_TOTAL - 1;
        seekVideo(TOTAL_FRAMES - 1);
      } else if (newVF < 0) {
        // Clamp to min.
        window.scrollBy({ top: -vf * spf });
        virtualFrameRef.current = 0;
        seekVideo(0);
        if (wasAtEnd) {
          hasReachedEndRef.current = false;
          onLeaveBack?.();
        }
      } else {
        virtualFrameRef.current = newVF;
        seekVideo(newVF);
        window.scrollBy({ top: framesAdvanced * direction * spf });

        // Entering the end zone (video reached last frame → show content).
        if (!wasAtEnd && newVF >= TOTAL_FRAMES - 1) {
          hasReachedEndRef.current = true;
          onReachEnd?.();
        }
        // Leaving the end zone going back up → hide content immediately.
        else if (wasAtEnd && newVF < TOTAL_FRAMES - 1) {
          hasReachedEndRef.current = false;
          onLeaveBack?.();
        }
      }
    };

    // ── Sync on mount if page was reloaded mid-scroll ──────────────────────
    const syncOnMount = () => {
      const rect = container.getBoundingClientRect();
      if (rect.top < 0 && rect.bottom > window.innerHeight) {
        const scrolledIn = -rect.top;
        const effectiveRange = container.offsetHeight - window.innerHeight;
        const progress = Math.min(1, scrolledIn / effectiveRange);
        const vf = Math.round(progress * (VIRTUAL_TOTAL - 1));
        virtualFrameRef.current = vf;
        seekVideo(vf);
        if (vf >= TOTAL_FRAMES - 1) {
          hasReachedEndRef.current = true;
          onReachEnd?.();
        }
      }
    };

    const setup = () => {
      syncOnMount();
      window.addEventListener('wheel', onWheel, { passive: false });
    };

    if (video.readyState >= 1) {
      setup();
    } else {
      const onLoaded = () => {
        setup();
        video.removeEventListener('loadedmetadata', onLoaded);
      };
      video.addEventListener('loadedmetadata', onLoaded);
    }

    return () => {
      window.removeEventListener('wheel', onWheel);
      pinned.style.position = '';
      pinned.style.top = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
