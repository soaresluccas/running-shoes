import { useState, useCallback } from 'react';
import { useVideoPreloader } from '@/hooks/useVideoPreloader';
import HeroPreloader from '@/components/HeroPreloader';
import HeroSection from '@/components/HeroSection';

function Home() {
  const [preloaderComplete, setPreloaderComplete] = useState(false);

  const { progress, isLoaded, error, videoBlobUrl } = useVideoPreloader({
    videoSrc: '/video/hero-optimized.mp4',
    fallbackTimeout: 15,
  });

  const handlePreloaderComplete = useCallback(() => {
    setPreloaderComplete(true);
  }, []);

  return (
    <main className="relative min-h-screen bg-brand-dark">
      {/* Preloader — covers everything while video loads */}
      <HeroPreloader
        progress={progress}
        isLoaded={isLoaded || !!error}
        error={error}
        onComplete={handlePreloaderComplete}
      />

      {/* Hero section — only renders after preloader completes */}
      {preloaderComplete && (
        <HeroSection
          videoBlobUrl={videoBlobUrl}
          isLoaded={isLoaded}
        />
      )}

      {/* Next section placeholder — clean scroll handoff */}
      <section className="relative min-h-screen bg-brand-dark px-6 sm:px-10 lg:px-16 py-24">
        <div className="max-w-6xl mx-auto">
          <div className="w-12 h-0.5 bg-white/10 mb-8" />
          <h2 className="text-4xl sm:text-5xl md:text-6xl font-black leading-tight text-gradient max-w-3xl">
            O Futuro da Corrida
          </h2>
          <p className="mt-6 text-base sm:text-lg text-white/30 max-w-xl leading-relaxed">
            Próximas seções serão adicionadas aqui — feed de produtos,
            avaliações, tecnologia e muito mais.
          </p>
        </div>
      </section>
    </main>
  );
}

export default function App() {
  return <Home />;
}
