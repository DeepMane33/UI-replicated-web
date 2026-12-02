import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { makePeel, scrollPeel } from '../utils/sweetAnimations';
import { TapeKind } from '../utils/tapeAssets';

interface PeelTapeStripProps {
  kind?: TapeKind;
  dir?: number;
  from?: number;
  mode?: 'scroll' | 'reveal' | 'manual';
  progress?: number;
  inK?: number;
  outK?: number;
  className?: string;
}

export const PeelTapeStrip: React.FC<PeelTapeStripProps> = ({
  kind = 'masking',
  dir = 90,
  from = 0.55,
  mode = 'scroll',
  progress,
  inK = 0.92,
  outK = 0.48,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const peelRef = useRef<ReturnType<typeof makePeel> | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const peel = makePeel(el, { kind, dir, from, to: 0 });
    peelRef.current = peel;

    let cleanup: (() => void) | undefined;

    if (mode === 'scroll') {
      cleanup = scrollPeel(el, peel, { inK, outK });
    } else if (mode === 'reveal') {
      const io = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            gsap.to(peel, {
              progress: 1,
              duration: 0.78,
              delay: 0.25,
              ease: 'power2.inOut',
            });
            io.disconnect();
          }
        },
        { threshold: 0.15 }
      );
      io.observe(el);
      cleanup = () => {
        io.disconnect();
        peel.destroy();
      };
    } else {
      peel.progress = progress ?? 1;
      cleanup = () => peel.destroy();
    }

    return () => {
      cleanup?.();
    };
  }, [kind, dir, from, mode, inK, outK]);

  useEffect(() => {
    if (mode === 'manual' && peelRef.current && progress !== undefined) {
      gsap.to(peelRef.current, {
        progress,
        duration: 0.55,
        ease: 'power2.out',
      });
    }
  }, [progress, mode]);

  return (
    <div
      ref={ref}
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    />
  );
};
