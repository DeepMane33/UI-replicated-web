import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

export const WaveBand: React.FC = () => {
  const bandRef = useRef<HTMLDivElement>(null);
  const textPathRef = useRef<SVGTextPathElement>(null);

  useEffect(() => {
    const band = bandRef.current;
    const textPath = textPathRef.current;
    if (!band || !textPath) return;

    const state = { offset: 0 };
    const tween = gsap.to(state, {
      offset: -900,
      duration: 14,
      ease: 'none',
      repeat: -1,
    });

    let lastY = window.scrollY;
    let ts = 1;

    const tick = () => {
      const delta = window.scrollY - lastY;
      lastY = window.scrollY;
      const target = gsap.utils.clamp(-4, 5, 1 + 0.35 * delta);
      ts += (target - ts) * (Math.abs(target - 1) > Math.abs(ts - 1) ? 0.12 : 0.035);
      tween.timeScale(ts);
      textPath.setAttribute('startOffset', `${state.offset}px`);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          tween.resume();
          gsap.ticker.add(tick);
        } else {
          tween.pause();
          gsap.ticker.remove(tick);
        }
      },
      { rootMargin: '300px' }
    );

    io.observe(band);

    return () => {
      io.disconnect();
      tween.kill();
      gsap.ticker.remove(tick);
    };
  }, []);

  const unit =
    'A PERSONAL ARCHIVE OF CODE, CREATIVITY & FREEDOM  ★  BUILT TO FEEL ALIVE  ★  ';
  const repeated = unit.repeat(6);

  return (
    <div
      ref={bandRef}
      className="relative w-full overflow-hidden py-4 select-none pointer-events-none"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1440 180"
        className="w-[110%] -ml-[5%] h-auto overflow-visible"
        preserveAspectRatio="none"
      >
        <defs>
          <path
            id="sweettape-wave-path"
            d="M -200 100 Q 180 25, 540 100 T 1260 100 T 1980 100"
          />
        </defs>

        {/* Cream masking tape ribbon behind text */}
        <use
          href="#sweettape-wave-path"
          fill="none"
          stroke="#f4f3ef"
          strokeWidth="62"
          strokeLinecap="round"
        />
        <use
          href="#sweettape-wave-path"
          fill="none"
          stroke="rgba(1, 57, 0, 0.12)"
          strokeWidth="64"
          strokeDasharray="6 14"
        />

        <text
          fill="#013900"
          fontFamily="Oswald, Arial Narrow, sans-serif"
          fontWeight="700"
          fontSize="26"
          letterSpacing="2"
          dominantBaseline="central"
        >
          <textPath ref={textPathRef} href="#sweettape-wave-path" startOffset="0">
            {repeated}
          </textPath>
        </text>
      </svg>
    </div>
  );
};
