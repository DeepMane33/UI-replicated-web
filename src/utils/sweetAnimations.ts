import gsap from 'gsap';
import { getTapeStripUrl, TapeKind } from './tapeAssets';

export function splitChars(
  el: HTMLElement,
  { arc = false, indexVar = false }: { arc?: boolean; indexVar?: boolean } = {}
): HTMLElement[] {
  const text = el.textContent || '';
  el.setAttribute('aria-label', text.trim());
  el.textContent = '';
  const letters = [...text];
  return letters.map((ch, i) => {
    const clip = document.createElement('span');
    clip.className = 'clip';
    clip.setAttribute('aria-hidden', 'true');
    if (arc || indexVar) clip.style.setProperty('--i', String(i));
    if (arc) clip.style.setProperty('--letters', String(letters.length));
    const c = document.createElement('span');
    c.className = 'char';
    c.textContent = ch === ' ' ? '\u00A0' : ch;
    clip.append(c);
    el.append(clip);
    return c;
  });
}

export function splitWords(el: HTMLElement): HTMLElement[] {
  const words = (el.textContent || '').trim().split(/\s+/);
  el.setAttribute('aria-label', words.join(' '));
  el.textContent = '';
  return words.map((w) => {
    const clip = document.createElement('span');
    clip.className = 'body-clip';
    clip.setAttribute('aria-hidden', 'true');
    const rise = document.createElement('span');
    rise.className = 'body-rise';
    rise.textContent = w;
    clip.append(rise);
    el.append(clip, ' ');
    return rise;
  });
}

export function shuffle<T>(arr: T[]): T[] {
  return arr
    .map((v) => [Math.random(), v] as const)
    .sort((x, y) => x[0] - y[0])
    .map((p) => p[1]);
}

export const damp = (a: number, b: number, rate: number, dt: number) =>
  a + (b - a) * (1 - Math.exp(-rate * dt));

const BACK_FILTERS: Record<TapeKind, string> = {
  masking: 'brightness(0.88) sepia(0.2)',
  kraft: 'brightness(0.85) saturate(0.85)',
  black: 'brightness(0.55)',
  clear: 'brightness(0.75) opacity(0.6)',
  lime: 'brightness(0.78) hue-rotate(-5deg)',
};

export interface PeelControl {
  progress: number;
  destroy: () => void;
}

export function makePeel(
  el: HTMLElement,
  {
    kind = 'masking',
    dir = 90,
    from = 0.52,
    to = 0,
  }: { kind?: TapeKind; dir?: number; from?: number; to?: number } = {}
): PeelControl {
  el.classList.add('peel');
  el.innerHTML = '';

  const imgSrc = getTapeStripUrl(kind);

  const axis = document.createElement('div');
  axis.className = 'peel-axis';

  const face = document.createElement('div');
  face.className = 'peel-face';

  const flap = document.createElement('div');
  flap.className = 'peel-flap';

  [face, flap].forEach((part) => {
    const turn = document.createElement('div');
    turn.className = 'peel-turn';
    const img = new Image();
    img.src = imgSrc;
    img.alt = '';
    img.draggable = false;
    turn.append(img);
    part.append(turn);
    axis.append(part);
  });

  const flapImg = flap.querySelector('img');
  if (flapImg) {
    flapImg.style.filter = BACK_FILTERS[kind];
  }

  el.append(axis);

  const rad = (dir * Math.PI) / 180;
  let w = 0;
  let h = 0;
  let span = 0;
  let A = 0;

  const state = { progress: 0 };

  const draw = () => {
    if (!span) return;
    const cut = (from + state.progress * (to - from)) * span;
    const big = 10000;
    face.style.clipPath = `polygon(${-big}px ${cut}px, ${big}px ${cut}px, ${big}px ${big}px, ${-big}px ${big}px)`;
    flap.style.clipPath = `polygon(${-big}px ${-big}px, ${big}px ${-big}px, ${big}px ${cut}px, ${-big}px ${cut}px)`;
    flap.style.transform = `translateY(${2 * cut}px) scaleY(-1)`;
    flap.style.filter = `brightness(${1 + 0.2 * state.progress})`;
  };

  const layout = () => {
    w = el.offsetWidth;
    h = el.offsetHeight;
    if (!w || !h) return;
    span = w * Math.abs(Math.sin(rad)) + h * Math.abs(Math.cos(rad));
    A = Math.hypot(w, h) * 2;
    Object.assign(axis.style, {
      width: `${A}px`,
      height: `${span}px`,
      left: `${(w - A) / 2}px`,
      top: `${(h - span) / 2}px`,
      rotate: `${dir}deg`,
    });
    el.querySelectorAll<HTMLElement>('.peel-turn').forEach((t) => {
      Object.assign(t.style, {
        width: `${w}px`,
        height: `${h}px`,
        left: `${(A - w) / 2}px`,
        top: `${(span - h) / 2}px`,
        rotate: `${-dir}deg`,
      });
    });
    draw();
  };

  const ro = new ResizeObserver(layout);
  ro.observe(el);
  layout();

  return new Proxy(
    {
      get progress() {
        return state.progress;
      },
      set progress(val: number) {
        state.progress = val;
        draw();
      },
      destroy() {
        ro.disconnect();
      },
    },
    {}
  );
}

export function scrollPeel(
  el: HTMLElement,
  peel: PeelControl,
  { inK = 0.92, outK = 0.48 }: { inK?: number; outK?: number } = {}
): () => void {
  const ease = gsap.parseEase('power1.inOut');
  let active = false;

  const tick = () => {
    const r = el.getBoundingClientRect();
    const H = window.innerHeight;
    const toStart = r.top - H * inK;
    const toEnd = r.top + r.height / 2 - H * outK;
    if (toStart === toEnd) return;
    const t = gsap.utils.clamp(0, 1, -toStart / (toEnd - toStart));
    peel.progress = Math.round(ease(t) * 1000) / 1000;
  };

  const io = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting && !active) {
        active = true;
        gsap.ticker.add(tick);
      } else if (!entry.isIntersecting && active) {
        active = false;
        gsap.ticker.remove(tick);
      }
    },
    { rootMargin: '15%' }
  );

  io.observe(el);
  tick();

  return () => {
    io.disconnect();
    gsap.ticker.remove(tick);
    peel.destroy();
  };
}

export function initPoke(container: HTMLElement, chars: HTMLElement[]): () => void {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    return () => {};
  }

  const onMove = (e: PointerEvent) => {
    const fs = parseFloat(getComputedStyle(container).fontSize) || 64;
    for (const c of chars) {
      const r = c.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const t = gsap.utils.clamp(0, 1, 1 - Math.hypot(dx, dy) / (0.85 * fs));
      const a = t * t * (3 - 2 * t);
      gsap.to(c, {
        y: -0.09 * fs * a,
        rotation: -11 * a * gsap.utils.clamp(-1, 1, dx / (0.4 * fs)),
        scale: 1 + 0.08 * a,
        transformOrigin: '50% 100%',
        duration: 0.45,
        ease: 'power3.out',
        overwrite: 'auto',
      });
    }
  };

  const onLeave = () => {
    gsap.to(chars, {
      y: 0,
      rotation: 0,
      scale: 1,
      duration: 0.9,
      ease: 'elastic.out(1, 0.45)',
      stagger: { each: 0.014, from: 'center' },
      overwrite: 'auto',
    });
  };

  container.addEventListener('pointermove', onMove);
  container.addEventListener('pointerleave', onLeave);

  return () => {
    container.removeEventListener('pointermove', onMove);
    container.removeEventListener('pointerleave', onLeave);
  };
}
