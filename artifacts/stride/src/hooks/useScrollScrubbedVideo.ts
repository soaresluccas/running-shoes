import { useEffect, useRef } from 'react';

const TOTAL_FRAMES = 151;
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
  const currentFrameRef = useRef(0);
  const accumulatedDeltaRef = useRef(0);
  const hasReachedEndRef = useRef(false);

  useEffect(() => {
    const video = videoRef.current;
    const container = containerRef.current;
    const pinned = pinnedRef.current;

    if (!video || !container || !pinned) return;

    // Reduced-motion: autoplay loop, no scrub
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
    currentFrameRef.current = 0;
    hasReachedEndRef.current = false;

    // ── Sticky pin via CSS (replaces GSAP pin) ─────────────────────────────
    // The container (100vh + 300vh spacer) provides the scroll distance.
    // The pinned element sticks to top:0 for the full container height.
    pinned.style.position = 'sticky';
    pinned.style.top = '0';

    // ── Frame helpers ───────────────────────────────────────────────────────
    const seekToFrame = (frame: number) => {
      const duration = video.duration;
      if (!duration || isNaN(duration)) return;
      const clamped = Math.max(0, Math.min(TOTAL_FRAMES - 1, frame));
      currentFrameRef.current = clamped;
      video.currentTime = (clamped / (TOTAL_FRAMES - 1)) * duration;
    };

    // Scroll-per-frame: distribute the container's effective scroll range (300 vh)
    // evenly across TOTAL_FRAMES − 1 steps so that when the last frame is
    // reached the page scroll is exactly at the bottom of the container.
    const getScrollPerFrame = () => {
      const effectiveRange = container.offsetHeight - window.innerHeight;
      return effectiveRange / (TOTAL_FRAMES - 1);
    };

    // ── Is the sticky pin currently active? ────────────────────────────────
    // Active when the container top has scrolled above 0 AND the bottom is
    // still below the viewport bottom (i.e. pinnedRef is visually stuck).
    const isSticky = () => {
      const rect = container.getBoundingClientRect();
      return rect.top <= 0 && rect.bottom >= window.innerHeight;
    };

    // ── Wheel handler ───────────────────────────────────────────────────────
    const onWheel = (e: WheelEvent) => {
      if (!isSticky()) return;

      const frame = currentFrameRef.current;
      const goingDown = e.deltaY > 0;
      const goingUp = e.deltaY < 0;

      // At the boundaries, release control so the page can scroll freely.
      if (goingDown && frame >= TOTAL_FRAMES - 1) return;
      if (goingUp && frame <= 0) return;

      // We own this event — block native scroll.
      e.preventDefault();

      accumulatedDeltaRef.current += e.deltaY;

      const framesAdvanced = Math.floor(
        Math.abs(accumulatedDeltaRef.current) / FRAME_DELTA_THRESHOLD
      );
      if (framesAdvanced === 0) return;

      const direction = accumulatedDeltaRef.current > 0 ? 1 : -1;
      // Keep the leftover delta for the next event.
      accumulatedDeltaRef.current -=
        framesAdvanced * direction * FRAME_DELTA_THRESHOLD;

      const newFrame = frame + framesAdvanced * direction;

      if (newFrame >= TOTAL_FRAMES) {
        seekToFrame(TOTAL_FRAMES - 1);
        // Scroll page to container bottom so sticky releases cleanly.
        const spf = getScrollPerFrame();
        window.scrollBy({ top: (TOTAL_FRAMES - 1 - frame) * spf });
        if (!hasReachedEndRef.current) {
          hasReachedEndRef.current = true;
          onReachEnd?.();
        }
      } else if (newFrame < 0) {
        seekToFrame(0);
        window.scrollBy({ top: -frame * getScrollPerFrame() });
        if (hasReachedEndRef.current) {
          hasReachedEndRef.current = false;
          onLeaveBack?.();
        }
      } else {
        // If the user was at the end and now scrolls back up, hide content immediately.
        if (hasReachedEndRef.current && direction === -1) {
          hasReachedEndRef.current = false;
          onLeaveBack?.();
        }

        seekToFrame(newFrame);
        // Advance the page scroll proportionally so the sticky pin stays
        // calibrated and the exit happens at the right moment.
        window.scrollBy({ top: framesAdvanced * direction * getScrollPerFrame() });

        // Detect reaching the end boundary going forward.
        if (newFrame === TOTAL_FRAMES - 1 && !hasReachedEndRef.current) {
          hasReachedEndRef.current = true;
          onReachEnd?.();
        }
      }
    };

    // ── Sync on page load if user reloads mid-scroll ────────────────────────
    const syncOnMount = () => {
      const rect = container.getBoundingClientRect();
      if (rect.top < 0 && rect.bottom > window.innerHeight) {
        const scrolledIn = -rect.top;
        const effectiveRange = container.offsetHeight - window.innerHeight;
        const progress = Math.min(1, scrolledIn / effectiveRange);
        const frame = Math.round(progress * (TOTAL_FRAMES - 1));
        seekToFrame(frame);
        if (frame >= TOTAL_FRAMES - 1) {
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
