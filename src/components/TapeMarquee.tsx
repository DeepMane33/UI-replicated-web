import { useEffect, useRef } from 'react';
import gsap from 'gsap';

const TOP_TEXT =
  'CODE THAT FEELS ALIVE ✦ GUITAR AS LIBERATION ✦ ANIME TAUGHT ME PACING ✦ ';
const BOTTOM_TEXT =
  'NERO AI ✦ CYBERTRON OS ✦ THREAD CRAWLER ✦ KEEP SAILING ✦ GEAR 5 ✦ ';

export const TapeMarquee: React.FC = () => {
  const topRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const top = topRef.current;
    const bottom = bottomRef.current;
    if (!top || !bottom) return;

    const t1 = gsap.to(top, {
      xPercent: -50,
      duration: 26,
      ease: 'none',
      repeat: -1,
    });
    const t2 = gsap.fromTo(
      bottom,
      { xPercent: -50 },
      { xPercent: 0, duration: 30, ease: 'none', repeat: -1 }
    );

    return () => {
      t1.kill();
      t2.kill();
    };
  }, []);

  return (
    <div
      className="relative h-28 sm:h-36 -my-4 sm:-my-6 z-20 pointer-events-none select-none"
      aria-hidden="true"
    >
      <div className="absolute left-[-10%] w-[120%] top-2 sm:top-3 -rotate-[2.5deg] bg-[#f4f3ef] border-y-2 border-[#013900] py-2 shadow-[0_12px_26px_rgba(0,0,0,0.25)] overflow-hidden">
        <div ref={topRef} className="flex w-max whitespace-nowrap">
          {[0, 1].map((half) => (
            <span
              key={half}
              className="font-display font-bold text-xl sm:text-2xl tracking-wider text-[#013900] px-2"
            >
              {TOP_TEXT.repeat(6)}
            </span>
          ))}
        </div>
      </div>
      <div className="absolute left-[-10%] w-[120%] bottom-2 sm:bottom-3 rotate-[2deg] bg-[#b6fe00] border-y-2 border-[#013900] py-2 shadow-[0_12px_26px_rgba(0,0,0,0.25)] overflow-hidden">
        <div ref={bottomRef} className="flex w-max whitespace-nowrap">
          {[0, 1].map((half) => (
            <span
              key={half}
              className="font-display font-bold text-xl sm:text-2xl tracking-wider text-[#013900] px-2"
            >
              {BOTTOM_TEXT.repeat(6)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
