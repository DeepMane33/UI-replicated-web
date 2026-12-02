import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

const PANEL_COLORS = [
  'rgb(255, 123, 95)',
  'rgb(250, 128, 5)',
  'rgb(247, 208, 0)',
  'rgb(182, 254, 0)',
  'rgb(80, 203, 255)',
  'rgb(46, 62, 172)',
];

// Clean SVG badge for the 3D-sliced peeling preloader sticker
const STICKER_SVG = encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 382 236">
  <rect x="8" y="8" width="366" height="220" rx="28" fill="#034102" stroke="#013900" stroke-width="6"/>
  <rect x="20" y="20" width="342" height="196" rx="20" fill="none" stroke="#b6fe00" stroke-width="3" stroke-dasharray="10 8"/>
  <text x="191" y="132" text-anchor="middle" font-family="Oswald, Arial Narrow, sans-serif" font-weight="700" font-size="88" letter-spacing="-2" fill="#b6fe00">DEEP33M</text>
  <text x="191" y="180" text-anchor="middle" font-family="Inter Tight, sans-serif" font-weight="700" font-size="18" letter-spacing="5" fill="#f4f3ef">DIGITAL ARCHIVE</text>
</svg>
`);

const STICKER_URL = `url("data:image/svg+xml,${STICKER_SVG}")`;
const COLS = 36;

interface PreloaderProps {
  onComplete: () => void;
}

export const Preloader: React.FC<PreloaderProps> = ({ onComplete }) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.dispatchEvent(new Event('sweettape:sweeping'));
      window.dispatchEvent(new Event('sweettape:revealed'));
      setDone(true);
      onComplete();
      return;
    }

    const root = rootRef.current;
    const mark = markRef.current;
    if (!root || !mark) return;

    document.documentElement.dataset.loading = 'true';
    window.scrollTo(0, 0);

    const sheet = root.querySelector<HTMLElement>('.preloader-sheet');
    const layers = Array.from(root.querySelectorAll<HTMLElement>('.preloader-layer'));
    const panels = [sheet, ...layers].filter((p): p is HTMLElement => Boolean(p));

    // Build 36 vertical 3D folding slices for the center sticker
    const W = mark.offsetWidth || 220;
    const H = (W * 118) / 191;
    const cw = W / COLS;
    mark.style.perspective = `${6.6 * W}px`;

    const st = document.createElement('div');
    st.className = 'preloader-sticker';

    interface Slice {
      col: HTMLDivElement;
      ink: HTMLDivElement;
      sheen: HTMLDivElement;
      back: HTMLDivElement;
    }
    const cols: Slice[] = [];

    for (let i = 0; i < COLS; i++) {
      const col = document.createElement('div');
      col.className = 'preloader-col';
      Object.assign(col.style, {
        left: `${i * cw}px`,
        width: `${cw + 1.4}px`,
        height: `${H}px`,
      });
      const pos = `${-i * cw}px 0`;

      const ink = document.createElement('div');
      Object.assign(ink.style, {
        backgroundImage: STICKER_URL,
        backgroundSize: `${W}px ${H}px`,
        backgroundPosition: pos,
      });

      const sheen = document.createElement('div');
      Object.assign(sheen.style, {
        backgroundImage:
          'linear-gradient(118deg, transparent 20%, rgba(255,255,255,0.22) 50%, transparent 80%)',
        backgroundSize: `${W}px ${H}px`,
        WebkitMaskImage: STICKER_URL,
        maskImage: STICKER_URL,
        WebkitMaskSize: `${W}px ${H}px`,
        maskSize: `${W}px ${H}px`,
        WebkitMaskPosition: pos,
        maskPosition: pos,
        mixBlendMode: 'screen',
      });

      const back = document.createElement('div');
      Object.assign(back.style, {
        background: '#60a000',
        WebkitMaskImage: STICKER_URL,
        maskImage: STICKER_URL,
        WebkitMaskSize: `${W}px ${H}px`,
        maskSize: `${W}px ${H}px`,
        WebkitMaskPosition: pos,
        maskPosition: pos,
        display: 'none',
      });

      col.append(ink, sheen, back);
      st.append(col);
      cols.push({ col, ink, sheen, back });
    }
    mark.append(st);

    const s = {
      alpha: 0,
      scale: 0.62,
      rotX: -78,
      y: 0.064 * W,
      phase: 0,
      sheen: 0,
      fold: 1,
      bend: 1.85,
      wave: 0.35,
    };

    const smooth = (t: number) => {
      const c = Math.min(1, Math.max(0, t));
      return c * c * (3 - 2 * c);
    };

    const drawSticker = () => {
      let x = 0;
      let z = 0;
      const pts = cols.map((_, i) => {
        const r = (i + 0.5) / COLS;
        const th =
          s.bend * (r - 0.5) +
          s.fold * smooth((r - 0.22) / 0.18) +
          s.wave * Math.sin(2 * Math.PI * (1.95 * r - s.phase));
        const hx = (Math.cos(th) * cw) / 2;
        const hz = (Math.sin(th) * cw) / 2;
        x += hx;
        z += hz;
        const mid = { x, z, th };
        x += hx;
        z += hz;
        return mid;
      });

      const cx = x / 2;
      const z0 = pts[Math.floor(COLS / 2)].z;
      pts.forEach((p, i) => {
        const c = cols[i];
        const cos = Math.cos(p.th);
        c.col.style.transform = `translate3d(${
          p.x - cx - (i + 0.5) * cw + W / 2
        }px,0,${p.z - z0}px) rotateY(${-p.th}rad)`;
        const front = cos >= 0;
        c.ink.style.display = c.sheen.style.display = front ? '' : 'none';
        c.back.style.display = front ? 'none' : '';
        c.col.style.filter = `brightness(${
          front ? Math.max(0.25, 1 - 0.45 * (1 - cos)) : Math.max(0.25, -cos)
        })`;
        c.sheen.style.backgroundPositionX = `${-i * cw + (2 * s.sheen - 1) * W}px`;
      });

      st.style.transform = `translate3d(0,${s.y}px,0) rotateX(${s.rotX}deg) scale(${s.scale})`;
      st.style.opacity = String(s.alpha);
    };

    gsap.ticker.add(drawSticker);

    const stickerTl = gsap
      .timeline({
        delay: 0.15,
        onStart: () => {
          mark.style.visibility = 'visible';
        },
      })
      .to(s, { alpha: 1, duration: 0.22, ease: 'none' }, 0)
      .to(s, { scale: 1, duration: 0.78, ease: 'back.out(2.6)' }, 0)
      .to(s, { rotX: 0, duration: 0.78, ease: 'back.out(2.1)' }, 0)
      .to(s, { y: 0, duration: 0.78, ease: 'power3.out' }, 0)
      .to(s, { phase: 0.6, duration: 1.5, ease: 'none' }, 0)
      .to(s, { sheen: 1, duration: 0.9, ease: 'power1.inOut' }, 0)
      .to(s, { fold: 0, duration: 0.62, ease: 'sine.inOut' }, 0.18)
      .to(s, { bend: -1.1, duration: 0.62, ease: 'sine.inOut' }, 0.18)
      .to(s, { bend: 0, duration: 0.35, ease: 'sine.inOut' }, 0.8)
      .to(s, { wave: 0, duration: 1.3, ease: 'elastic.out(1, 0.42)' }, 0.18);

    const sweepTl = gsap.timeline();
    let start = 1.65;
    panels.forEach((p, i) => {
      if (i > 0) {
        start += 0.08 * (1 + (((0.618034 * i) % 1) * 2 - 1) * 0.35);
      }
      sweepTl.to(
        p,
        {
          yPercent: -102,
          duration: 0.95 * (1 + 0.018 * i),
          ease: 'power3.inOut',
        },
        start
      );
    });

    const D = 0.95 * (1 + 0.018 * 6);
    sweepTl.call(
      () => {
        window.dispatchEvent(new Event('sweettape:sweeping'));
      },
      undefined,
      start + 0.3 * D
    );
    sweepTl.call(
      () => {
        delete document.documentElement.dataset.loading;
        window.dispatchEvent(new Event('sweettape:revealed'));
        onComplete();
      },
      undefined,
      start + 0.52 * D
    );
    sweepTl.call(
      () => {
        gsap.ticker.remove(drawSticker);
        st.remove();
        setDone(true);
      },
      undefined,
      start + D + 0.05
    );

    return () => {
      gsap.ticker.remove(drawSticker);
      stickerTl.kill();
      sweepTl.kill();
      delete document.documentElement.dataset.loading;
    };
  }, [onComplete]);

  if (done) return null;

  return (
    <div ref={rootRef} className="site-preloader" aria-hidden="true">
      <div className="preloader-sheet arc-cut" style={{ zIndex: 7 }}>
        <div ref={markRef} className="preloader-mark" />
      </div>
      {PANEL_COLORS.map((color, idx) => (
        <div
          key={color}
          className="preloader-layer arc-cut"
          style={{ background: color, zIndex: 6 - idx }}
        />
      ))}
    </div>
  );
};
