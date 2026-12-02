import { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export const CustomCursorAndProgress: React.FC = () => {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [label, setLabel] = useState('');
  const [enabled] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(hover: hover) and (pointer: fine)').matches
      : false
  );

  useEffect(() => {
    if (!enabled) return;

    const dot = dotRef.current;
    const ring = ringRef.current;
    const labelEl = labelRef.current;
    if (!dot || !ring || !labelEl) return;

    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    let rafId = 0;
    let hasMoved = false;

    const onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
      if (!hasMoved) {
        hasMoved = true;
        rx = mx;
        ry = my;
        dot.style.opacity = '1';
        ring.style.opacity = '1';
      }
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`;
    };

    const onOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest<HTMLElement>('a, button, [data-cursor], input, textarea');
      const text = interactive?.dataset.cursor || '';
      const inputEl = interactive instanceof HTMLInputElement ? interactive : null;
      const isRange = inputEl?.type === 'range';
      const isField =
        (interactive?.tagName === 'INPUT' && !isRange) ||
        interactive?.tagName === 'TEXTAREA';
      setLabel(isRange ? 'SLIDE' : isField ? 'TYPE' : text);
      ring.classList.toggle('is-active', Boolean(interactive));
      ring.classList.toggle('has-label', Boolean(text || isField || isRange));
    };

    const onDown = () => ring.classList.add('is-down');
    const onUp = () => ring.classList.remove('is-down');
    const onLeave = () => {
      dot.style.opacity = '0';
      ring.style.opacity = '0';
    };

    const tick = () => {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mouseover', onOver, { passive: true });
    window.addEventListener('mousedown', onDown, { passive: true });
    window.addEventListener('mouseup', onUp, { passive: true });
    document.documentElement.addEventListener('mouseleave', onLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseover', onOver);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  return (
    <>
      {/* Analog film grain + soft vignette overlay */}
      <div className="film-grain-layer" aria-hidden="true" />
      <div className="cinema-vignette" aria-hidden="true" />

      {/* Measuring-tape scroll progress */}
      <ScrollProgressTape />
      <BackToTopTab />

      {enabled && (
        <>
          <div ref={ringRef} className="custom-cursor-ring" aria-hidden="true">
            <span ref={labelRef} className="custom-cursor-label">
              {label}
            </span>
          </div>
          <div ref={dotRef} className="custom-cursor-dot" aria-hidden="true" />
        </>
      )}
    </>
  );
};

const BackToTopTab: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight * 1.1);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <button
      type="button"
      data-cursor="TOP"
      aria-label="Back to top"
      onClick={() => window.dispatchEvent(new Event('deep33m:scrolltop'))}
      className={`fixed bottom-5 right-5 z-[130] w-12 h-12 rounded-full bg-[#013900] text-[#b6fe00] border-2 border-[#b6fe00] shadow-xl flex items-center justify-center transition-all duration-300 hover:scale-110 ${
        visible
          ? 'opacity-100 translate-y-0 pointer-events-auto'
          : 'opacity-0 translate-y-6 pointer-events-none'
      }`}
    >
      <ArrowUp className="w-5 h-5" />
    </button>
  );
};

const ScrollProgressTape: React.FC = () => {
  const fillRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fill = fillRef.current;
    const tag = tagRef.current;
    if (!fill || !tag) return;

    let rafId = 0;
    const update = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      fill.style.transform = `scaleX(${p})`;
      tag.style.left = `${(p * 100).toFixed(1)}%`;
      tag.textContent = `${Math.round(p * 100)}%`;
      rafId = 0;
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    update();

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div className="scroll-tape-track" aria-hidden="true">
      <div ref={fillRef} className="scroll-tape-fill" />
      <div ref={tagRef} className="scroll-tape-tag">
        0%
      </div>
    </div>
  );
};
