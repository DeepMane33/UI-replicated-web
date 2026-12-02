import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Preloader } from './components/Preloader';
import { TapeMenu } from './components/TapeMenu';
import { HeroSection } from './components/HeroSection';
import { StuffILikeSlider } from './components/StuffILikeSlider';
import { CraftJourney } from './components/CraftJourney';
import { ProjectsAndTerminalSection } from './components/ProjectsAndTerminalSection';
import { SoundLabSection } from './components/SoundLabSection';
import { TapeMarquee } from './components/TapeMarquee';
import { StickyWallSection } from './components/StickyWallSection';
import { PhysicsFooter } from './components/PhysicsFooter';
import { CustomCursorAndProgress } from './components/CustomCursorAndProgress';
import { fireTapeConfetti, initSecretCode } from './utils/tapeConfetti';

gsap.registerPlugin(ScrollTrigger);

export function App() {
  const lenisRef = useRef<Lenis | null>(null);
  const [midnight, setMidnight] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('deep33m-midnight') === '1';
  });
  const [secretToast, setSecretToast] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('midnight', midnight);
    try {
      localStorage.setItem('deep33m-midnight', midnight ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }, [midnight]);

  useEffect(() => {
    ScrollTrigger.config({ ignoreMobileResize: true });

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.5,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });
    lenisRef.current = lenis;
    lenis.stop();

    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Recalculate scroll scenes once assets/layout settle
  useEffect(() => {
    const t = window.setTimeout(() => ScrollTrigger.refresh(), 700);
    return () => window.clearTimeout(t);
  }, []);

  // Back-to-top tape tab
  useEffect(() => {
    const onTop = () => {
      if (lenisRef.current) lenisRef.current.scrollTo(0, { duration: 1.5 });
      else window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('deep33m:scrolltop', onTop);
    return () => window.removeEventListener('deep33m:scrolltop', onTop);
  }, []);

  // Secret liberation mode (Konami code or terminal `gear5`)
  useEffect(() => {
    const trigger = () => {
      setSecretToast(true);
      fireTapeConfetti(window.innerWidth * 0.25, window.innerHeight * 0.75);
      setTimeout(() => fireTapeConfetti(window.innerWidth * 0.75, window.innerHeight * 0.7), 220);
      setTimeout(() => fireTapeConfetti(window.innerWidth * 0.5, window.innerHeight * 0.45), 480);
      window.setTimeout(() => setSecretToast(false), 4200);
    };
    const cleanupSecret = initSecretCode(trigger);
    window.addEventListener('deep33m:gear5', trigger);
    return () => {
      cleanupSecret();
      window.removeEventListener('deep33m:gear5', trigger);
    };
  }, []);

  const handlePreloaderComplete = useCallback(() => {
    lenisRef.current?.start();
    ScrollTrigger.refresh();
  }, []);

  const handleNavigate = useCallback((id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { duration: 1.4 });
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#034102] text-[#013900] selection:bg-[#034102] selection:text-[#b6fe00]">
      <Preloader onComplete={handlePreloaderComplete} />
      <CustomCursorAndProgress />
      <TapeMenu
        onNavigate={handleNavigate}
        midnight={midnight}
        onToggleMidnight={() => setMidnight((m) => !m)}
      />

      {secretToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[900] px-6 py-3 rounded-2xl bg-[#013900] text-[#b6fe00] border-2 border-[#b6fe00] font-display text-2xl tracking-wider shadow-2xl animate-bounce">
          GEAR 5 // LIBERATION MODE UNLOCKED!
        </div>
      )}

      <main>
        <HeroSection onNavigate={handleNavigate} />
        <StuffILikeSlider />
        <CraftJourney />
        <ProjectsAndTerminalSection />
        <TapeMarquee />
        <SoundLabSection />
        <StickyWallSection />
      </main>

      <PhysicsFooter />
    </div>
  );
}

export default App;
