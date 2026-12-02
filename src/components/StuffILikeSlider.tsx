import React, { useEffect, useRef, useState, useCallback } from 'react';
import gsap from 'gsap';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { INTEREST_SLIDES, InterestSlide } from '../data/deepData';
import { PeelTapeStrip } from './PeelTapeStrip';
import { soundEngine } from '../utils/sound';

export const StuffILikeSlider: React.FC = () => {
  const [curIdx, setCurIdx] = useState(0);
  const [displaySlide, setDisplaySlide] = useState<InterestSlide>(INTEREST_SLIDES[0]);
  const [baseBg, setBaseBg] = useState<string>(INTEREST_SLIDES[0].bg);
  const [tapeProgress, setTapeProgress] = useState(0);

  const secRef = useRef<HTMLElement>(null);
  const nextLayerRef = useRef<HTMLDivElement>(null);
  const centerCardRef = useRef<HTMLDivElement>(null);
  const shot1Ref = useRef<HTMLDivElement>(null);
  const shot2Ref = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);
  const tagsRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLParagraphElement>(null);
  const railButtonsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const railState = useRef({ rot: 180 });
  const busyTl = useRef<gsap.core.Timeline | null>(null);
  const curRef = useRef(0);

  const placeRail = useCallback(() => {
    const count = INTEREST_SLIDES.length;
    const isSmall = window.innerWidth < 640;
    const radius = isSmall ? 84 : 118;
    railButtonsRef.current.forEach((btn, i) => {
      if (!btn) return;
      const angle = ((i * (360 / count) + railState.current.rot) * Math.PI) / 180;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      btn.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px)`;
    });
  }, []);

  useEffect(() => {
    placeRail();
    window.addEventListener('resize', placeRail);
    return () => window.removeEventListener('resize', placeRail);
  }, [placeRail]);

  // Initial scroll entrance
  useEffect(() => {
    const sec = secRef.current;
    if (!sec) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setTapeProgress(1);
          io.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    io.observe(sec);
    return () => io.disconnect();
  }, []);

  // Mouse parallax tilt on center 3D card
  useEffect(() => {
    const card = centerCardRef.current;
    const sec = secRef.current;
    if (!card || !sec || !window.matchMedia('(hover: hover)').matches) return;

    const onMove = (e: PointerEvent) => {
      const r = card.getBoundingClientRect();
      const nx = gsap.utils.clamp(-1, 1, (e.clientX - (r.left + r.width / 2)) / 240);
      const ny = gsap.utils.clamp(-1, 1, (e.clientY - (r.top + r.height / 2)) / 240);
      gsap.to(card, {
        rotateY: nx * 10,
        rotateX: -ny * 8,
        duration: 0.5,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    };

    const onLeave = () => {
      gsap.to(card, {
        rotateY: 0,
        rotateX: 0,
        duration: 0.7,
        ease: 'elastic.out(1, 0.5)',
      });
    };

    sec.addEventListener('pointermove', onMove);
    sec.addEventListener('pointerleave', onLeave);
    return () => {
      sec.removeEventListener('pointermove', onMove);
      sec.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  const go = useCallback(
    (nextIndex: number) => {
      const len = INTEREST_SLIDES.length;
      const targetIdx = ((nextIndex % len) + len) % len;
      if (targetIdx === curRef.current) return;

      busyTl.current?.progress(1);
      curRef.current = targetIdx;
      setCurIdx(targetIdx);

      const s = INTEREST_SLIDES[targetIdx];
      soundEngine.playSlideChange();

      const sec = secRef.current;
      const nextLayer = nextLayerRef.current;
      const centerCard = centerCardRef.current;
      const shot1 = shot1Ref.current;
      const shot2 = shot2Ref.current;
      const wordEl = wordRef.current;
      const tagsEl = tagsRef.current;
      const copyEl = copyRef.current;

      const tl = gsap.timeline();
      busyTl.current = tl;

      // 1. Rotate orbital dial shortest path
      const step = 360 / len;
      const delta = (((180 - targetIdx * step - railState.current.rot) % 360) + 540) % 360 - 180;
      tl.to(
        railState.current,
        {
          rot: railState.current.rot + delta,
          duration: 0.85,
          ease: 'sine.inOut',
          onUpdate: placeRail,
        },
        0.05
      );

      // 2. Curved-edge background color sweep
      if (sec && nextLayer) {
        const H = sec.offsetHeight + 120;
        nextLayer.style.background = s.bg;
        tl.fromTo(
          nextLayer,
          { y: -H },
          { y: 0, duration: 1.05, ease: 'power2.out' },
          0
        ).call(
          () => {
            setBaseBg(s.bg);
            gsap.set(nextLayer, { y: -H - 60 });
          },
          undefined,
          1.08
        );
      }

      // 3. Center 3D coin flip
      if (centerCard) {
        tl.to(
          centerCard,
          { rotateY: 90, scale: 0.92, duration: 0.36, ease: 'power2.in' },
          0.08
        );
      }

      // 4. Giant word dip out
      if (wordEl) {
        const chars = wordEl.querySelectorAll('.word-char');
        tl.to(
          chars,
          { yPercent: 120, duration: 0.28, stagger: 0.03, ease: 'power2.in' },
          0.04
        );
      }

      // 5. Tags & copy exit
      if (tagsEl) {
        tl.to(
          tagsEl.children,
          { x: -35, opacity: 0, duration: 0.26, stagger: 0.04, ease: 'power2.in' },
          0.08
        );
      }
      if (copyEl) {
        tl.to(copyEl, { y: 18, opacity: 0, duration: 0.24, ease: 'power2.in' }, 0.08);
      }

      // 6. Polaroid showcase cards edge-on flip
      [shot1, shot2].forEach((sh, k) => {
        if (!sh) return;
        tl.to(
          sh,
          { rotateY: 90, z: -50, duration: 0.34, ease: 'power2.in' },
          0.14 + k * 0.14
        );
      });

      // Midpoint state swap & entrance
      const swapTime = 0.48;
      tl.call(
        () => {
          setDisplaySlide(s);
          setTapeProgress(0.35);
          requestAnimationFrame(() => {
            if (centerCard) {
              gsap.fromTo(
                centerCard,
                { rotateY: -90, scale: 0.92 },
                { rotateY: 0, scale: 1, duration: 0.44, ease: 'back.out(1.4)' }
              );
            }
            if (wordEl) {
              const chars = wordEl.querySelectorAll('.word-char');
              gsap.fromTo(
                chars,
                { yPercent: 120 },
                {
                  yPercent: 0,
                  duration: 0.45,
                  stagger: 0.04,
                  ease: 'power3.out',
                }
              );
            }
            if (tagsEl) {
              gsap.fromTo(
                tagsEl.children,
                { x: -30, opacity: 0 },
                {
                  x: 0,
                  opacity: 1,
                  duration: 0.45,
                  stagger: 0.05,
                  ease: 'power3.out',
                }
              );
            }
            if (copyEl) {
              gsap.fromTo(
                copyEl,
                { y: 20, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.5, ease: 'power3.out' }
              );
            }
            [shot1, shot2].forEach((sh, k) => {
              if (!sh) return;
              gsap.fromTo(
                sh,
                { rotateY: -90, z: -50 },
                {
                  rotateY: 0,
                  z: 0,
                  duration: 0.42,
                  delay: k * 0.12,
                  ease: 'power2.out',
                }
              );
            });
            setTimeout(() => setTapeProgress(1), 160);
          });
        },
        undefined,
        swapTime
      );
    },
    [placeRail]
  );

  // Keyboard arrow navigation when section is in view
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const sec = secRef.current;
      if (!sec) return;
      const r = sec.getBoundingClientRect();
      if (r.top > window.innerHeight * 0.6 || r.bottom < window.innerHeight * 0.3) return;
      if (e.key === 'ArrowRight') go(curRef.current + 1);
      if (e.key === 'ArrowLeft') go(curRef.current - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const activeSlide = INTEREST_SLIDES[curIdx];

  return (
    <section
      id="interests"
      ref={secRef}
      className="relative overflow-hidden py-24 sm:py-32 paper-overlay arc-cut -mt-[6vw] pt-[12vw]"
      style={{ backgroundColor: baseBg }}
    >
      {/* Curved-edge color sweep layer */}
      <div
        ref={nextLayerRef}
        className="absolute inset-x-0 top-0 h-[115%] arc-cut pointer-events-none z-0"
        style={{ transform: 'translateY(-120%)' }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12 sm:mb-16">
          <div>
            <p
              className="font-mono-code text-xs sm:text-sm tracking-[0.2em] uppercase font-semibold mb-2 transition-colors duration-300"
              style={{ color: displaySlide.ink }}
            >
              {displaySlide.eyebrow}
            </p>
            <h2
              className="font-display font-bold text-5xl sm:text-6xl lg:text-7xl leading-[0.88] tracking-tight transition-colors duration-300"
              style={{ color: displaySlide.ink }}
            >
              STUFF I LIKE
            </h2>
          </div>
          <p
            className="font-note text-xl sm:text-2xl transition-colors duration-300"
            style={{ color: displaySlide.ink }}
          >
            things i spend my free time on.
          </p>
        </div>

        {/* SweetTape 3-Column Orbital Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-6 items-center">
          {/* LEFT: Orbital Dial + Tags + Copy */}
          <div className="lg:col-span-4 flex flex-col items-start gap-7">
            {/* Rotating Orbital Tape Dial */}
            <div className="flex items-center gap-6 w-full">
              <div className="relative w-52 h-52 sm:w-64 sm:h-64 shrink-0 -ml-14 sm:-ml-16">
                <div className="absolute inset-6 rounded-full border-2 border-dashed border-black/15" />
                {INTEREST_SLIDES.map((slide, idx) => {
                  const isActive = idx === curIdx;
                  return (
                    <button
                      key={slide.id}
                      ref={(el) => {
                        railButtonsRef.current[idx] = el;
                      }}
                      type="button"
                      onClick={() => go(idx)}
                      aria-label={`Select ${slide.word}`}
                      aria-pressed={isActive}
                      style={{
                        left: '50%',
                        top: '50%',
                        backgroundColor: slide.bg,
                        borderColor: isActive ? '#013900' : 'rgba(255,255,255,0.65)',
                        zIndex: isActive ? 10 : 2,
                      }}
                      className={`absolute w-12 h-12 sm:w-14 sm:h-14 rounded-full border-[3px] shadow-md flex items-center justify-center font-display font-bold text-xs tracking-wider text-[#013900] transition-transform duration-300 cursor-pointer ${
                        isActive ? 'scale-125 shadow-xl' : 'scale-95 hover:scale-110'
                      }`}
                    >
                      <span className="w-4 h-4 rounded-full bg-white/80 border border-black/20 flex items-center justify-center text-[9px] font-mono-code">
                        {idx + 1}
                      </span>
                    </button>
                  );
                })}
                <div
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-mono-code uppercase tracking-widest pointer-events-none"
                  style={{ color: displaySlide.ink }}
                >
                  SPIN →
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span
                  className="text-xs font-mono-code uppercase tracking-widest opacity-75"
                  style={{ color: displaySlide.ink }}
                >
                  PICK A REEL
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {INTEREST_SLIDES.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => go(idx)}
                      className={`px-2 py-0.5 rounded text-[11px] font-mono-code font-bold transition-all cursor-pointer ${
                        idx === curIdx
                          ? 'bg-[#013900] text-[#b6fe00] scale-105'
                          : 'bg-black/10 text-[#013900] hover:bg-black/20'
                      }`}
                    >
                      0{idx + 1}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Category Tags */}
            <div ref={tagsRef} className="flex flex-wrap gap-2">
              {displaySlide.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3.5 py-1.5 rounded-full font-display font-bold text-sm tracking-wider shadow-sm"
                  style={{
                    backgroundColor: displaySlide.tagBg,
                    color: displaySlide.tagInk,
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Copy */}
            <p
              ref={copyRef}
              className="text-base sm:text-lg font-medium leading-relaxed max-w-md transition-colors duration-300"
              style={{ color: displaySlide.ink }}
            >
              {displaySlide.copy}
            </p>

            {/* Prev / Next Controls */}
            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => go(curIdx - 1)}
                aria-label="Previous interest"
                className="w-12 h-12 rounded-full bg-[#f4f3ef] text-[#013900] flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-transform cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => go(curIdx + 1)}
                aria-label="Next interest"
                className="w-12 h-12 rounded-full bg-[#013900] text-[#b6fe00] flex items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-transform cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <span
                className="ml-2 font-mono-code text-xs uppercase tracking-widest"
                style={{ color: activeSlide.ink }}
              >
                {displaySlide.badgeText}
              </span>
            </div>
          </div>

          {/* CENTER: 3D Coin-Flipping Key Visual + Giant Arched Cutout Word */}
          <div className="lg:col-span-4 flex flex-col items-center justify-center relative py-6">
            <div style={{ perspective: '1100px' }} className="relative w-full max-w-[330px]">
              <div
                ref={centerCardRef}
                data-cursor="FLIP"
                className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-[#f4f3ef] bg-[#034102] aspect-[4/4.6]"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <img
                  src={displaySlide.centerImg}
                  alt={displaySlide.word}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-[#f4f3ef]/95 text-[#013900] font-mono-code font-bold text-xs shadow">
                  {displaySlide.kanjiOrSymbol}
                </div>
                <div className="absolute bottom-5 inset-x-5 text-center">
                  <div
                    className="font-display text-sm tracking-[0.25em] opacity-90 mb-0.5"
                    style={{ color: displaySlide.ring }}
                  >
                    THE OBSESSION
                  </div>
                  <div
                    ref={wordRef}
                    className="font-display font-bold text-5xl sm:text-6xl leading-none tracking-tight overflow-hidden"
                    style={{ color: displaySlide.wc === '#fcd805' ? '#fcd805' : '#f4f3ef' }}
                  >
                    {[...displaySlide.word].map((ch, idx) => (
                      <span key={idx} className="clip">
                        <span className="word-char inline-block">
                          {ch === ' ' ? '\u00A0' : ch}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: Two Perspective-Flipping Polaroid Cards with Peel Tape Strips */}
          <div className="lg:col-span-4 flex flex-row lg:flex-col items-center justify-center gap-5 sm:gap-7">
            <div style={{ perspective: '900px' }}>
              <div
                ref={shot1Ref}
                className="polaroid-card relative w-44 sm:w-56 -rotate-3"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <PeelTapeStrip
                  kind={displaySlide.tapeKind}
                  mode="manual"
                  progress={tapeProgress}
                  dir={90}
                  from={0.62}
                  className="absolute -top-4 left-1/2 -translate-x-1/2 w-24 h-8 rotate-2 z-20"
                />
                <div className="aspect-square overflow-hidden bg-black/10">
                  <img
                    src={displaySlide.shot1.img}
                    alt={displaySlide.shot1.caption}
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="mt-2.5 text-center font-note text-base font-bold text-[#013900]">
                  {displaySlide.shot1.caption}
                </p>
              </div>
            </div>

            <div style={{ perspective: '900px' }} className="lg:ml-14">
              <div
                ref={shot2Ref}
                className="polaroid-card relative w-44 sm:w-56 rotate-4"
                style={{ transformStyle: 'preserve-3d' }}
              >
                <PeelTapeStrip
                  kind={displaySlide.tapeKind}
                  mode="manual"
                  progress={tapeProgress}
                  dir={90}
                  from={0.54}
                  className="absolute -top-4 left-1/2 -translate-x-1/2 w-24 h-8 -rotate-3 z-20"
                />
                <div className="aspect-square overflow-hidden bg-black/10">
                  <img
                    src={displaySlide.shot2.img}
                    alt={displaySlide.shot2.caption}
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="mt-2.5 text-center font-note text-base font-bold text-[#013900]">
                  {displaySlide.shot2.caption}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
