import { useEffect, useState } from 'react';

interface HeroPreloaderProps {
  progress: number;
  isLoaded: boolean;
  error: string | null;
  onComplete: () => void;
}

export default function HeroPreloader({
  progress,
  isLoaded,
  error,
  onComplete,
}: HeroPreloaderProps) {
  const [phase, setPhase] = useState<'loading' | 'exiting' | 'done'>('loading');

  useEffect(() => {
    if (!isLoaded) {
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = '';
      };
    }

    // Brief hold at 100% so the user sees "PRONTO"
    const t1 = setTimeout(() => {
      document.body.style.overflow = '';
      setPhase('exiting');
    }, 450);

    // After panels finish sliding apart, unmount
    const t2 = setTimeout(() => {
      setPhase('done');
      onComplete();
    }, 450 + 800);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isLoaded, onComplete]);

  if (phase === 'done') return null;

  const displayProgress = error ? 100 : Math.min(progress, isLoaded ? 100 : 99);
  const exiting = phase === 'exiting';

  const panelBase =
    'absolute inset-x-0 bg-brand-dark transition-transform';
  const easing = 'cubic-bezier(0.76, 0, 0.24, 1)';
  const duration = '750ms';

  return (
    <div className="fixed inset-0 z-[999] overflow-hidden">
      {/* ── Top panel ── */}
      <div
        className={`${panelBase} top-0 h-1/2`}
        style={{
          transitionDuration: duration,
          transitionTimingFunction: easing,
          transform: exiting ? 'translateY(-100%)' : 'translateY(0)',
        }}
      />

      {/* ── Bottom panel ── */}
      <div
        className={`${panelBase} bottom-0 h-1/2`}
        style={{
          transitionDuration: duration,
          transitionTimingFunction: easing,
          transform: exiting ? 'translateY(100%)' : 'translateY(0)',
        }}
      />

      {/* ── Content — fades before panels split ── */}
      <div
        className="absolute inset-0 flex flex-col items-center justify-center select-none transition-opacity"
        style={{
          transitionDuration: '200ms',
          opacity: exiting ? 0 : 1,
        }}
      >
        {/* Brand icon */}
        <div className="mb-6 w-9 h-9 rounded-full bg-brand-red flex items-center justify-center">
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="white"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M22 6.5C22 9 20 11 17 11C14 11 12 9 12 6.5C12 4 14 2 17 2C20 2 22 4 22 6.5Z" />
            <path d="M13 12C13 12 9 16.5 6 18C3 19.5 2 22 2 22C2 22 4.5 21 6 18C7.5 15 12 11 12 11" />
            <path d="M16 13C16 13 14.5 13.5 12 16C9.5 18.5 9 20 9 20" />
          </svg>
        </div>

        {/* Wordmark */}
        <h1 className="text-[clamp(4.5rem,13vw,10rem)] font-black tracking-[-0.02em] text-white leading-none mb-10">
          STRIDE
        </h1>

        {/* Progress track */}
        <div className="w-44 sm:w-60">
          <div className="relative h-[1px] w-full bg-white/10 overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-brand-red transition-all duration-300 ease-out"
              style={{ width: `${displayProgress}%` }}
            />
          </div>

          <div className="mt-3 flex items-center justify-between">
            <span className="text-[9px] tracking-[0.35em] uppercase text-white/20 font-medium">
              {error ? 'Aguarde' : 'Carregando'}
            </span>
            <span className="text-[10px] font-mono text-white/40">
              {displayProgress >= 100 ? 'PRONTO' : `${displayProgress}%`}
            </span>
          </div>
        </div>

        {/* Footer label */}
        <p className="absolute bottom-10 text-[9px] tracking-[0.5em] uppercase text-white/10 font-medium">
          Running Shoes
        </p>
      </div>
    </div>
  );
}
