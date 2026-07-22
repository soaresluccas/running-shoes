'use client';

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
  const [visible, setVisible] = useState(true);
  const [showContent, setShowContent] = useState(true);

  useEffect(() => {
    if (isLoaded) {
      // Small delay for the "100%" to be visible
      const timer = setTimeout(() => {
        setShowContent(false);
        document.body.style.overflow = '';
        setTimeout(() => {
          setVisible(false);
          onComplete();
        }, 600);
      }, 400);
      return () => clearTimeout(timer);
    }

    // Block scroll while preloader is active
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = '';
    };
  }, [isLoaded, onComplete]);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-[999] flex flex-col items-center justify-center transition-opacity duration-600 ease-out ${
        showContent ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
      style={{
        background:
          'radial-gradient(ellipse at center, #1a1a2e 0%, #0D0D0D 100%)',
      }}
    >
      {/* Subtle background pattern */}
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
          backgroundSize: '40px 40px',
        }}
      />

      {/* Logo / Brand mark */}
      <div className="relative mb-12">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-red to-red-500 flex items-center justify-center">
          <svg
            width="28"
            height="28"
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
      </div>

      {/* Loading bar */}
      <div className="relative w-48 sm:w-56">
        <div className="h-[2px] w-full bg-white/5 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-brand-red to-red-400 rounded-full transition-all duration-300 ease-out"
            style={{ width: `${error ? 100 : progress}%` }}
          />
        </div>

        {/* Percentage text */}
        <div className="mt-4 text-center">
          {error ? (
            <span className="text-xs tracking-[0.2em] uppercase text-white/40">
              Carregando...
            </span>
          ) : (
            <span className="text-xs tracking-[0.15em] font-mono text-white/50">
              {progress < 100
                ? `${Math.min(progress, 99)}%`
                : 'PRONTO'}
            </span>
          )}
        </div>
      </div>

      {/* Brand name */}
      <div className="absolute bottom-12 left-0 right-0 text-center">
        <p className="text-[10px] tracking-[0.4em] uppercase text-white/15 font-medium">
          Running Shoes
        </p>
      </div>
    </div>
  );
}
