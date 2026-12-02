import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface HandwrittenNoteProps {
  lines: string[];
  className?: string;
  inkColor?: string;
  drawSpeed?: number;
}

export const HandwrittenNote: React.FC<HandwrittenNoteProps> = ({
  lines,
  className = '',
  inkColor = 'currentColor',
  drawSpeed = 1,
}) => {
  const noteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = noteRef.current;
    if (!el) return;

    const rx = el.querySelector('.hand-rule-x');
    const ry = el.querySelector('.hand-rule-y');
    const chars = Array.from(el.querySelectorAll<HTMLElement>('.hand-char'));

    gsap.set(chars, { opacity: 0 });
    gsap.set(rx, { scaleX: 0 });
    gsap.set(ry, { scaleY: 0 });

    const total = 0.7 * drawSpeed;
    const tl = gsap.timeline({ paused: true });

    if (rx && ry) {
      tl.to(rx, { scaleX: 1, duration: total * 0.55, ease: 'none' }, 0).to(
        ry,
        { scaleY: 1, duration: total * 0.45, ease: 'none' },
        total * 0.55
      );
    }

    let t = tl.duration() + 0.12 * drawSpeed;
    chars.forEach((c) => {
      tl.set(c, { opacity: 1 }, t);
      t += 0.045 * drawSpeed;
    });

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          tl.restart();
        } else {
          tl.pause(0);
        }
      },
      { rootMargin: '0px 0px -15% 0px' }
    );

    io.observe(el);

    return () => {
      io.disconnect();
      tl.kill();
    };
  }, [lines, drawSpeed]);

  return (
    <div
      ref={noteRef}
      className={`hand-note inline-flex items-start gap-2.5 ${className}`}
      style={{ color: inkColor }}
    >
      {/* L-shaped pen stroke */}
      <svg
        width="34"
        height="38"
        viewBox="0 0 34 38"
        fill="none"
        className="shrink-0 mt-1 overflow-visible"
        aria-hidden="true"
      >
        <line
          className="hand-rule-x"
          x1="0"
          y1="8"
          x2="24"
          y2="8"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          className="hand-rule-y"
          x1="24"
          y1="8"
          x2="24"
          y2="34"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      <div className="flex flex-col text-lg sm:text-xl leading-tight tracking-wide">
        {lines.map((line, li) => (
          <span key={li} className="block">
            {[...line].map((ch, ci) => (
              <span key={ci} className="hand-char">
                {ch}
              </span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
};
