import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CRAFT_CHAPTERS } from '../data/deepData';
import { PeelTapeStrip } from './PeelTapeStrip';
import { HandwrittenNote } from './HandwrittenNote';
import { splitChars, shuffle } from '../utils/sweetAnimations';

gsap.registerPlugin(ScrollTrigger);

export const CraftJourney: React.FC = () => {
  const secRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const sec = secRef.current;
    const title = titleRef.current;
    if (!sec || !title) return;

    const titleChars = splitChars(title);
    gsap.set(titleChars, { yPercent: 130 });

    const stTitle = ScrollTrigger.create({
      trigger: title,
      start: 'top 82%',
      once: true,
      onEnter: () => {
        gsap.to(shuffle(titleChars), {
          yPercent: 0,
          duration: 0.6,
          stagger: 0.015,
          ease: 'power3.out',
        });
      },
    });

    // Chapter letter reveals + SVG curved arrow stroke draws
    const cleanups: ScrollTrigger[] = [stTitle];

    sec.querySelectorAll<HTMLElement>('.craft-chapter').forEach((chap) => {
      const head = chap.querySelector<HTMLElement>('.craft-giant-word');
      const idxEl = chap.querySelector<HTMLElement>('.craft-index');
      const arrowLine = chap.querySelector<SVGPathElement>('.arrow-line');
      const arrowHead = chap.querySelector<SVGPathElement>('.arrow-head');

      if (head) {
        const chars = splitChars(head);
        gsap.set(chars, { yPercent: 130 });
        if (idxEl) gsap.set(idxEl, { autoAlpha: 0, scale: 0.85 });

        cleanups.push(
          ScrollTrigger.create({
            trigger: chap,
            start: 'top 76%',
            once: true,
            onEnter: () => {
              gsap.to(shuffle(chars), {
                yPercent: 0,
                duration: 0.65,
                stagger: 0.035,
                ease: 'power3.out',
              });
              if (idxEl) {
                gsap.to(idxEl, {
                  autoAlpha: 1,
                  scale: 1,
                  duration: 0.6,
                  ease: 'back.out(1.6)',
                });
              }
            },
          })
        );
      }

      if (arrowLine && arrowHead) {
        const l1 = arrowLine.getTotalLength();
        const l2 = arrowHead.getTotalLength();
        gsap.set(arrowLine, { strokeDasharray: `${l1} ${l1 + 2}`, strokeDashoffset: l1 + 1 });
        gsap.set(arrowHead, { strokeDasharray: `${l2} ${l2 + 2}`, strokeDashoffset: l2 + 1 });

        cleanups.push(
          ScrollTrigger.create({
            trigger: arrowLine,
            start: 'top 85%',
            once: true,
            onEnter: () => {
              gsap
                .timeline()
                .to(arrowLine, { strokeDashoffset: 0, duration: 0.85, ease: 'power2.inOut' })
                .to(arrowHead, { strokeDashoffset: 0, duration: 0.28, ease: 'power2.out' }, 0.78);
            },
          })
        );
      }
    });

    return () => {
      cleanups.forEach((st) => st.kill());
    };
  }, []);

  return (
    <section
      id="craft"
      ref={secRef}
      className="relative bg-[#f4f3ef] text-[#013900] paper-overlay arc-cut -mt-[6vw] pt-[12vw] pb-28 sm:pb-36 overflow-hidden"
    >
      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
        {/* Top Intro */}
        <div className="max-w-4xl mb-16 sm:mb-24">
          <p className="font-mono-code text-xs sm:text-sm tracking-[0.22em] uppercase text-[#034102]/70 mb-3">
            WHAT I ACTUALLY LOVE TO DO
          </p>
          <h2
            ref={titleRef}
            className="font-display font-bold text-4xl sm:text-6xl lg:text-7xl leading-[0.9] tracking-tight text-[#013900]"
          >
            CODE, GUITAR &amp; STORYTELLING HELD TOGETHER WITH OBSESSION.
          </h2>
        </div>

        {/* 3 Zig-Zag Chapters */}
        <div className="space-y-24 sm:space-y-32">
          {CRAFT_CHAPTERS.map((chap, idx) => {
            const isEven = idx % 2 === 1;
            return (
              <div key={chap.index} className="craft-chapter relative">
                {/* Giant Headline Row */}
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2 mb-8 sm:mb-12">
                  <span
                    className="craft-index font-display font-bold text-4xl sm:text-6xl px-4 py-1 rounded-2xl border-2 border-[#013900]"
                    style={{ backgroundColor: chap.accent, color: '#013900' }}
                  >
                    {chap.index}
                  </span>
                  <span className="font-display font-bold text-5xl sm:text-7xl lg:text-8xl tracking-tight text-[#013900]/30">
                    {chap.verb}
                  </span>
                  <h3 className="craft-giant-word font-display font-bold text-6xl sm:text-8xl lg:text-[7rem] leading-[0.86] tracking-tight text-[#013900]">
                    {chap.role}
                  </h3>
                </div>

                {/* Zig-Zag Content Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                  {/* Polaroid Visual with Peeling Tape */}
                  <div
                    className={`lg:col-span-5 flex justify-center ${
                      isEven ? 'lg:order-2' : 'lg:order-1'
                    }`}
                  >
                    <div
                      className={`polaroid-card relative w-full max-w-[340px] ${
                        isEven ? 'rotate-3' : '-rotate-3'
                      } transition-transform duration-500 hover:rotate-0`}
                    >
                      <PeelTapeStrip
                        kind={chap.tapeKind}
                        mode="scroll"
                        dir={88}
                        from={0.58}
                        className="absolute -top-5 left-1/2 -translate-x-1/2 w-32 h-10 -rotate-2 z-20"
                      />

                      <div className="aspect-[4/4.1] overflow-hidden bg-[#034102]">
                        <img
                          src={chap.img}
                          alt={chap.imgAlt}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="mt-3 flex items-center justify-between px-1">
                        <span className="font-note text-lg font-bold text-[#013900]">
                          {chap.stickerLabel}
                        </span>
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-mono-code font-bold text-[#013900]"
                          style={{ backgroundColor: chap.accent }}
                        >
                          #{chap.index}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Narrative + Pills + Handwritten Note */}
                  <div
                    className={`lg:col-span-7 space-y-6 ${
                      isEven ? 'lg:order-1' : 'lg:order-2'
                    }`}
                  >
                    <div className="space-y-4 text-base sm:text-lg leading-relaxed text-[#013900]/90 font-medium">
                      {chap.paragraphs.map((p, pIdx) => (
                        <p key={pIdx}>{p}</p>
                      ))}
                    </div>

                    {/* Gear / Ranking / Stack Pills */}
                    <div className="flex flex-wrap gap-2.5 pt-2">
                      {chap.pills.map((pill) => (
                        <span
                          key={pill}
                          className="px-4 py-1.5 rounded-xl bg-white border-2 border-[#013900]/15 font-mono-code text-xs sm:text-sm font-semibold text-[#013900] shadow-sm"
                        >
                          {pill}
                        </span>
                      ))}
                    </div>

                    <div className="pt-3">
                      <HandwrittenNote
                        lines={chap.noteLines}
                        inkColor="var(--note-ink, #034102)"
                      />
                    </div>
                  </div>
                </div>

                {/* Hand-Drawn SVG Curved Arrow to Next Chapter */}
                {idx < CRAFT_CHAPTERS.length - 1 && (
                  <div className="hidden lg:flex justify-center mt-14 -mb-12 pointer-events-none">
                    <svg
                      width="170"
                      height="96"
                      viewBox="0 0 170 96"
                      fill="none"
                      className={isEven ? '-scale-x-100' : ''}
                    >
                      <path
                        className="arrow-line"
                        d="M12 10 C60 16, 118 40, 148 82"
                        stroke="#034102"
                        strokeWidth="2.5"
                        strokeDasharray="6 6"
                        strokeLinecap="round"
                      />
                      <path
                        className="arrow-head"
                        d="M128 78 L149 83 L141 64"
                        stroke="#034102"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
