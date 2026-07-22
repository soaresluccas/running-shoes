'use client';

import { useEffect, useRef, useCallback } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface UseScrollScrubbedVideoOptions {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  containerRef: React.RefObject<HTMLDivElement | null>;
  pinnedRef: React.RefObject<HTMLDivElement | null>;
  onReachEnd?: () => void;
  onLeaveBack?: () => void;
  scrubAmount?: number;
}

export function useScrollScrubbedVideo({
  videoRef,
  containerRef,
  pinnedRef,
  onReachEnd,
  onLeaveBack,
  scrubAmount = 0.5,
}: UseScrollScrubbedVideoOptions) {
  const isReducedMotionRef = useRef(false);
  const animationRef = useRef<gsap.core.Tween | null>(null);
  const triggerRef = useRef<ScrollTrigger | null>(null);
  const hasReachedEndRef = useRef(false);

  const checkReducedMotion = useCallback(() => {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }, []);

  useEffect(() => {
    isReducedMotionRef.current = checkReducedMotion();

    const video = videoRef.current;
    const container = containerRef.current;
    const pinned = pinnedRef.current;

    if (!video || !container || !pinned) return;

    // Ensure video metadata is loaded
    if (video.readyState < 1) {
      const handleLoaded = () => {
        setupAnimation();
        video.removeEventListener('loadedmetadata', handleLoaded);
      };
      video.addEventListener('loadedmetadata', handleLoaded);
      return () => {
        video.removeEventListener('loadedmetadata', handleLoaded);
      };
    }

    setupAnimation();

    function setupAnimation() {
      if (!video || !container || !pinned) return;

      const reducedMotion = checkReducedMotion();
      isReducedMotionRef.current = reducedMotion;

      if (reducedMotion) {
        // For reduced motion: simple autoplay loop, no scrub
        video.muted = true;
        video.playsInline = true;
        video.loop = true;
        video.play().catch(() => {});
        return;
      }

      video.muted = true;
      video.playsInline = true;
      video.loop = false;

      // Set initial frame to first frame
      video.currentTime = 0;

      // Create the scrub animation
      const tween = gsap.to(video, {
        currentTime: video.duration || 5.03,
        ease: 'none',
        scrollTrigger: {
          trigger: container,
          start: 'top top',
          end: 'bottom bottom',
          scrub: scrubAmount,
          pin: pinned,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            // If we've been called back from end (scrolling up)
            if (self.progress < 1 && hasReachedEndRef.current) {
              hasReachedEndRef.current = false;
            }
          },
          onEnter: () => {
            video?.play().catch(() => {});
          },
          onLeave: () => {
            if (!hasReachedEndRef.current) {
              hasReachedEndRef.current = true;
              // Ensure we're at the last frame
              if (video) {
                video.currentTime = video.duration - 0.01;
              }
              onReachEnd?.();
            }
          },
          onEnterBack: () => {
            if (hasReachedEndRef.current) {
              hasReachedEndRef.current = false;
              onLeaveBack?.();
            }
          },
          onLeaveBack: () => {
            // Scrolled back above the trigger
            video?.play().catch(() => {});
          },
        },
      });

      animationRef.current = tween;
      triggerRef.current = tween.scrollTrigger as ScrollTrigger;
    }

    // Handle resize
    const handleResize = () => {
      ScrollTrigger.refresh();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      animationRef.current?.kill();
      if (triggerRef.current) {
        triggerRef.current.kill();
        triggerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
