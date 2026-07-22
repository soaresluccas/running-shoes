import { useRef, useState, useEffect, useCallback } from 'react';
import { useScrollScrubbedVideo } from '@/hooks/useScrollScrubbedVideo';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface HeroSectionProps {
  videoBlobUrl: string | null;
  isLoaded: boolean;
}

export default function HeroSection({ videoBlobUrl, isLoaded }: HeroSectionProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pinnedRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const headlineRef = useRef<HTMLHeadingElement | null>(null);
  const ctaRef = useRef<HTMLDivElement | null>(null);
  const sidebarRef = useRef<HTMLDivElement | null>(null);
  const revealTlRef = useRef<gsap.core.Timeline | null>(null);
  const [showContent, setShowContent] = useState(false);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);

  // Prefer blob URL when available, fallback to direct source
  useEffect(() => {
    if (videoBlobUrl) {
      setVideoSrc(videoBlobUrl);
    } else if (isLoaded) {
      // Fallback: use direct video source (no blob)
      setVideoSrc('/video/hero-optimized.mp4');
    }
  }, [videoBlobUrl, isLoaded]);

  // GSAP timeline for revealing content at the end of scroll
  useEffect(() => {
    if (!showContent || !contentRef.current) return;

    // Kill any previous timeline before creating a new one
    revealTlRef.current?.kill();

    const tl = gsap.timeline({
      defaults: {
        ease: 'power3.out',
        duration: 0.8,
      },
    });
    revealTlRef.current = tl;

    // Reset initial states
    const header = headerRef.current;
    const headline = headlineRef.current;
    const cta = ctaRef.current;
    const sidebar = sidebarRef.current;

    if (header) {
      tl.fromTo(header, { y: -20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6 }, 0);
    }

    if (headline) {
      const lines = headline.querySelectorAll('.wipe-line');
      lines.forEach((line, i) => {
        const bar = line.querySelector('.wipe-bar') as HTMLElement | null;
        const text = line.querySelector('.reveal-item') as HTMLElement | null;
        if (!bar || !text) return;

        const t = 0.2 + i * 0.55; // stagger each word

        // Ensure clean initial state
        tl.set(bar,  { scaleX: 0, transformOrigin: 'left center' }, t);
        tl.set(text, { opacity: 0, y: 0 }, t);

        // 1. Bar expands right, covering the text
        tl.to(bar, { scaleX: 1, transformOrigin: 'left center', duration: 0.28, ease: 'power2.in' }, t);

        // 2. Reveal text exactly when bar is fully open
        tl.set(text, { opacity: 1 }, t + 0.28);

        // 3. Bar retracts to the right, exposing the text below
        tl.to(bar, { scaleX: 0, transformOrigin: 'right center', duration: 0.28, ease: 'power2.out' }, t + 0.28);
      });
    }

    if (cta) {
      const ctaElements = cta.querySelectorAll('.reveal-item');
      ctaElements.forEach((el, i) => {
        tl.fromTo(
          el,
          { y: 30, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.6 },
          0.6 + i * 0.12
        );
      });
    }

    if (sidebar) {
      tl.fromTo(sidebar, { x: 40, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8 }, 0.4);
    }

    return () => {
      tl.kill();
      revealTlRef.current = null;
    };
  }, [showContent]);

  const handleReachEnd = useCallback(() => {
    // Kill any running exit timeline before triggering entrance
    if (revealTlRef.current) {
      revealTlRef.current.kill();
      revealTlRef.current = null;
    }
    setShowContent(true);
  }, []);

  const handleLeaveBack = useCallback(() => {
    // Kill any running entrance timeline
    if (revealTlRef.current) {
      revealTlRef.current.kill();
      revealTlRef.current = null;
    }

    const header  = headerRef.current;
    const headline = headlineRef.current;
    const cta     = ctaRef.current;
    const sidebar = sidebarRef.current;

    const tl = gsap.timeline({
      defaults: { ease: 'power2.in' },
      onComplete: () => {
        // Reset all elements for the next entrance so it replays cleanly
        if (header)   gsap.set(header,  { y: -20, opacity: 0 });
        if (headline) {
          gsap.set(headline.querySelectorAll('.wipe-bar'),    { scaleX: 0, transformOrigin: 'left center' });
          gsap.set(headline.querySelectorAll('.reveal-item'), { opacity: 0, y: 0 });
        }
        if (cta)     gsap.set(cta.querySelectorAll('.reveal-item'), { y: 30, opacity: 0 });
        if (sidebar)  gsap.set(sidebar, { x: 40, opacity: 0 });
        setShowContent(false);
      },
    });
    revealTlRef.current = tl;

    // Sidebar slides right
    if (sidebar) tl.to(sidebar, { x: 40, opacity: 0, duration: 0.22 }, 0);

    // CTA slides down
    if (cta) {
      tl.to(cta.querySelectorAll('.reveal-item'), { y: 20, opacity: 0, duration: 0.18, stagger: 0.04 }, 0);
    }

    // Headline: reverse wipe — bar expands from RIGHT, hides text, retracts LEFT
    if (headline) {
      headline.querySelectorAll('.wipe-line').forEach((line, i) => {
        const bar  = line.querySelector('.wipe-bar')    as HTMLElement | null;
        const text = line.querySelector('.reveal-item') as HTMLElement | null;
        if (!bar || !text) return;
        const t = 0.04 + i * 0.09;
        tl.set(bar,  { scaleX: 0, transformOrigin: 'right center' }, t);
        tl.to(bar,   { scaleX: 1, transformOrigin: 'right center', duration: 0.2, ease: 'power2.in'  }, t);
        tl.set(text, { opacity: 0 }, t + 0.2);
        tl.to(bar,   { scaleX: 0, transformOrigin: 'left center',  duration: 0.2, ease: 'power2.out' }, t + 0.2);
      });
    }

    // Header slides up
    if (header) tl.to(header, { y: -20, opacity: 0, duration: 0.22 }, 0.08);
  }, []);

  const handleVideoRef = (el: HTMLVideoElement | null) => {
    (videoRef as React.MutableRefObject<HTMLVideoElement | null>).current = el;
  };

  return (
    <>
      {/* Scroll trigger container — 400vh total (100vh pinned + 300vh spacer) for scrubbing */}
      <div ref={containerRef} className="relative">
        {/* Pinned video area — stays fixed via ScrollTrigger pin */}
        <div
          ref={pinnedRef}
          className="relative w-full h-screen overflow-hidden"
        >
          {/* Video background */}
          {videoSrc && (
            <video
              ref={handleVideoRef}
              className="absolute inset-0 w-full h-full object-cover"
              poster="/video/poster.jpg"
              muted
              playsInline
              preload="auto"
            >
              <source src={videoSrc} type="video/mp4" />
              <source src="/video/hero.webm" type="video/webm" />
            </video>
          )}

          {/* Fallback poster if no video */}
          {!videoSrc && (
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: 'url(/video/poster.jpg)' }}
            />
          )}

          {/* Dark overlay for text readability */}
          <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/30 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20" />

          {/* Content overlay — appears when scroll reaches end */}
          <div
            ref={contentRef}
            className={`absolute inset-0 z-10 transition-opacity duration-500 ${
              showContent ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            {/* Header */}
            <header
              ref={headerRef}
              className="reveal-section"
            >
              <nav className="flex items-center justify-between px-6 sm:px-10 lg:px-16 py-6">
                {/* Logo */}
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-red to-red-500 flex items-center justify-center">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="white"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M22 6.5C22 9 20 11 17 11C14 11 12 9 12 6.5C12 4 14 2 17 2C20 2 22 4 22 6.5Z" />
                      <path d="M13 12C13 12 9 16.5 6 18C3 19.5 2 22 2 22C2 22 4.5 21 6 18C7.5 15 12 11 12 11" />
                    </svg>
                  </div>
                  <span className="text-sm font-semibold tracking-wider uppercase">
                    STRIDE
                  </span>
                </div>

                {/* Nav links */}
                <div className="hidden md:flex items-center gap-8">
                  {['Coleção', 'Performance', 'História'].map((item) => (
                    <a
                      key={item}
                      href="#"
                      className="text-sm text-white/70 hover:text-white transition-colors duration-300 tracking-wider uppercase"
                    >
                      {item}
                    </a>
                  ))}
                </div>

                {/* Menu button */}
                <button
                  className="w-10 h-10 flex items-center justify-center rounded-full border border-white/10 hover:border-white/30 hover:bg-white/5 transition-all duration-300"
                  aria-label="Menu"
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  >
                    <line x1="3" y1="7" x2="21" y2="7" />
                    <line x1="3" y1="12" x2="21" y2="12" />
                    <line x1="3" y1="17" x2="21" y2="17" />
                  </svg>
                </button>
              </nav>
            </header>

            {/* Main content area — flex to split left/right */}
            <div className="absolute inset-0 px-6 sm:px-10 lg:px-16 pb-16 sm:pb-20 flex items-end">
              <div className="w-full flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
                {/* Left side: Headline + price + description + CTA */}
                <div className="max-w-2xl">
                  {/* Eyebrow label */}
                  <div className="reveal-item mb-4">
                    <span className="inline-block text-[10px] tracking-[0.3em] uppercase text-white/40 font-medium bg-white/5 px-3 py-1.5 rounded-full border border-white/5">
                      Novo Lançamento 2026
                    </span>
                  </div>

                  {/* Headline */}
                  <h1
                    ref={headlineRef}
                    className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl xl:text-9xl font-black leading-[0.9] tracking-tight"
                  >
                    {['VELOCIDADE', 'PURA'].map((word) => (
                      <div key={word} className="wipe-line relative overflow-hidden">
                        {/* Orange wipe bar — expanded by GSAP, initially invisible */}
                        <div
                          className="wipe-bar pointer-events-none absolute inset-0 bg-orange-500 z-10"
                          style={{ transform: 'scaleX(0)', transformOrigin: 'left center' }}
                        />
                        <span className="reveal-item block text-gradient" style={{ opacity: 0 }}>
                          {word}
                        </span>
                      </div>
                    ))}
                  </h1>

                  {/* Price + description row */}
                  <div className="reveal-item mt-6 flex flex-wrap items-center gap-6">
                    <span className="text-3xl sm:text-4xl font-bold text-white">
                      R$ 899
                    </span>
                    <span className="text-xs sm:text-sm text-white/40 max-w-xs leading-relaxed">
                      Projetado para corredores que buscam o máximo desempenho. Carbono integrado, retorno de energia incomparável.
                    </span>
                  </div>

                  {/* CTA */}
                  <div ref={ctaRef} className="reveal-item mt-8 flex flex-wrap gap-4">
                    <button className="group relative overflow-hidden rounded-full bg-brand-red px-8 py-3.5 sm:px-10 sm:py-4 text-sm font-semibold tracking-wider uppercase text-white transition-all duration-300 hover:bg-red-600 active:scale-[0.97]">
                      <span className="relative z-10">Comprar Agora</span>
                      <span className="absolute inset-0 bg-gradient-to-r from-red-600 to-red-500 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    </button>
                    <button className="rounded-full border border-white/15 px-8 py-3.5 sm:px-10 sm:py-4 text-sm font-medium tracking-wider uppercase text-white/70 transition-all duration-300 hover:border-white/40 hover:text-white hover:bg-white/5 active:scale-[0.97]">
                      Ver Coleção
                    </button>
                  </div>
                </div>

                {/* Right side: Sidebar cards */}
                <div ref={sidebarRef} className="flex-shrink-0">
                  <div className="flex flex-col gap-3">
                    {/* Card 1: Shop Now */}
                    <div className="glass-card rounded-2xl p-4 sm:p-5 min-w-[200px] glass-card-hover cursor-pointer">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-white/10 to-white/5 flex items-center justify-center overflow-hidden">
                          <div className="w-8 h-8 rounded bg-white/5" />
                        </div>
                        <div>
                          <p className="text-[11px] tracking-wider uppercase text-white/30">
                            Mais Vendido
                          </p>
                          <p className="text-sm font-semibold text-white">
                            Stride Pro X
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-white/40">4 cores disponíveis</span>
                        <span className="text-xs font-semibold text-brand-red">
                          R$ 899
                        </span>
                      </div>
                      {/* Color dots */}
                      <div className="flex gap-1.5 mt-3">
                        {['#E62828', '#1976D2', '#111111', '#FFFFFF'].map(
                          (color) => (
                            <div
                              key={color}
                              className="w-4 h-4 rounded-full border border-white/10"
                              style={{ backgroundColor: color }}
                            />
                          )
                        )}
                      </div>
                    </div>

                    {/* Card 2: Stats */}
                    <div className="glass-card rounded-2xl p-4 sm:p-5 min-w-[200px] glass-card-hover cursor-pointer">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-2xl font-bold text-white">
                            42g
                          </p>
                          <p className="text-[10px] tracking-wider uppercase text-white/30 mt-0.5">
                            Peso
                          </p>
                        </div>
                        <div>
                          <p className="text-2xl font-bold text-white">
                            87%
                          </p>
                          <p className="text-[10px] tracking-wider uppercase text-white/30 mt-0.5">
                            Retorno
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Card 3: Rating */}
                    <div className="glass-card rounded-2xl p-4 sm:p-5 min-w-[200px] glass-card-hover cursor-pointer">
                      <div className="flex items-center gap-2">
                        <div className="flex">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <svg
                              key={star}
                              width="12"
                              height="12"
                              viewBox="0 0 24 24"
                              fill={star <= 4 ? '#E62828' : 'none'}
                              stroke={star <= 4 ? '#E62828' : 'rgba(255,255,255,0.2)'}
                              strokeWidth="1.5"
                            >
                              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                            </svg>
                          ))}
                        </div>
                        <span className="text-xs font-medium text-white/60">
                          4.8 (2.4k)
                        </span>
                      </div>
                      <p className="text-[11px] tracking-wider uppercase text-white/30 mt-1">
                        Avaliação média
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Scroll indicator */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
              <span className="text-[9px] tracking-[0.3em] uppercase text-white/20">
                Role para explorar
              </span>
              <div className="w-5 h-8 rounded-full border border-white/10 flex items-start justify-center p-1">
                <div className="w-1 h-2 rounded-full bg-white/30 animate-bounce" />
              </div>
            </div>
          </div>
        </div>

        {/* SPACER — MUST be inside the container for ScrollTrigger to have enough scroll distance!
            Total container height: 100vh (pinned) + 300vh (spacer) = 400vh
            ScrollTrigger maps this full range to video.currentTime (0 → duration) */}
        <div className="h-[300vh]" />
      </div>

      {isLoaded && videoSrc && (
        <VideoScrubber
          videoRef={videoRef}
          containerRef={containerRef}
          pinnedRef={pinnedRef}
          onReachEnd={handleReachEnd}
          onLeaveBack={handleLeaveBack}
        />
      )}
    </>
  );
}

// Separate component to run GSAP hooks after video is loaded
function VideoScrubber({
  videoRef,
  containerRef,
  pinnedRef,
  onReachEnd,
  onLeaveBack,
}: {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  containerRef: React.RefObject<HTMLDivElement | null>;
  pinnedRef: React.RefObject<HTMLDivElement | null>;
  onReachEnd: () => void;
  onLeaveBack: () => void;
}) {
  useScrollScrubbedVideo({
    videoRef,
    containerRef,
    pinnedRef,
    onReachEnd,
    onLeaveBack,
  });

  return null;
}
