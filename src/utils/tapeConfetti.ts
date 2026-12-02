// Custom physics-driven tape-strip confetti engine (no external dependencies)

import { soundEngine } from './sound';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vr: number;
  color: string;
  accent: string;
  life: number;
  maxLife: number;
  shape: 'tape' | 'disc' | 'star';
  phase: number;
}

const COLORS = [
  { base: '#b6fe00', accent: '#034102' },
  { base: '#fa8005', accent: '#fcd805' },
  { base: '#50CBFF', accent: '#007db2' },
  { base: '#FF7B5F', accent: '#a82712' },
  { base: '#F7D000', accent: '#a88700' },
  { base: '#f4f3ef', accent: '#013900' },
  { base: '#FF66B3', accent: '#9e1256' },
];

let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let particles: Particle[] = [];
let rafId = 0;
let lastTime = 0;

function ensureCanvas() {
  if (canvas) return;
  if (typeof document === 'undefined') return;
  canvas = document.createElement('canvas');
  canvas.style.cssText =
    'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999;';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  ctx = canvas.getContext('2d');
  const resize = () => {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);
}

function spawn(originX?: number, originY?: number) {
  ensureCanvas();
  const W = window.innerWidth;
  const H = window.innerHeight;
  const count = 150;

  for (let i = 0; i < count; i++) {
    const pal = COLORS[i % COLORS.length];
    const shapeRoll = Math.random();
    const shape: Particle['shape'] =
      shapeRoll < 0.62 ? 'tape' : shapeRoll < 0.85 ? 'disc' : 'star';

    const startX = originX ?? W / 2 + (Math.random() - 0.5) * 120;
    const startY = originY ?? H + 30;

    const angle = (-Math.PI / 2) + (Math.random() - 0.5) * 1.55;
    const speed = 10 + Math.random() * 14;

    const maxLife = 2.4 + Math.random() * 1.6;
    particles.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed * (originX !== undefined ? 0.75 : 1),
      vy: Math.sin(angle) * speed * (originY !== undefined ? 0.85 : 1),
      w: shape === 'tape' ? 32 + Math.random() * 46 : 14 + Math.random() * 22,
      h: shape === 'tape' ? 10 + Math.random() * 14 : 14 + Math.random() * 18,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.28,
      color: pal.base,
      accent: pal.accent,
      life: maxLife,
      maxLife,
      shape,
      phase: Math.random() * Math.PI * 2,
    });
  }

  if (!rafId) {
    lastTime = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  // Play celebratory percussion if sound is enabled
  [0, 90, 180, 300, 440].forEach((delay, idx) => {
    setTimeout(() => soundEngine.playPop(0.55 + idx * 0.1), delay);
  });
}

function drawStar(c: CanvasRenderingContext2D, r: number) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.closePath();
}

function tick(now: number) {
  if (!ctx || !canvas) {
    rafId = 0;
    return;
  }
  const dt = Math.min((now - lastTime) / 16.67, 2.5);
  lastTime = now;
  const W = window.innerWidth;
  const H = window.innerHeight;
  ctx.clearRect(0, 0, W, H);

  particles = particles.filter((p) => p.life > 0 && p.y < H + 140);

  for (const p of particles) {
    p.life -= dt / 60;
    p.phase += 0.08 * dt;
    p.vy += 0.22 * dt;
    p.vx *= Math.pow(0.992, dt);
    p.vy *= Math.pow(0.996, dt);
    p.x += (p.vx + Math.sin(p.phase) * 0.8) * dt;
    p.y += p.vy * dt;
    p.rot += p.vr * dt;

    const fade = Math.min(1, p.life / 0.45);
    const scaleY = 0.35 + Math.abs(Math.cos(p.phase * 0.7)) * 0.65;

    ctx.save();
    ctx.globalAlpha = Math.max(0, fade);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(1, scaleY);

    if (p.shape === 'tape') {
      // Serrated tape strip body
      ctx.fillStyle = p.color;
      ctx.beginPath();
      const w = p.w;
      const h = p.h;
      ctx.moveTo(-w / 2, -h / 2);
      ctx.lineTo(w / 2 - 5, -h / 2);
      ctx.lineTo(w / 2, -h / 4);
      ctx.lineTo(w / 2 - 4, 0);
      ctx.lineTo(w / 2, h / 4);
      ctx.lineTo(w / 2 - 5, h / 2);
      ctx.lineTo(-w / 2, h / 2);
      ctx.closePath();
      ctx.fill();
      // Center printed stripe
      ctx.fillStyle = p.accent;
      ctx.globalAlpha = Math.max(0, fade) * 0.45;
      ctx.fillRect(-w / 2 + 4, -1.2, w - 12, 2.4);
    } else if (p.shape === 'disc') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, p.w / 2.8, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      drawStar(ctx, p.w / 1.6);
      ctx.fill();
    }

    ctx.restore();
  }

  if (particles.length > 0) {
    rafId = requestAnimationFrame(tick);
  } else {
    rafId = 0;
    ctx.clearRect(0, 0, W, H);
  }
}

export function fireTapeConfetti(originX?: number, originY?: number) {
  spawn(originX, originY);
}

// Konami-style secret: ↑ ↑ ↓ ↓ ← → ← → B A
export function initSecretCode(onTrigger: () => void): () => void {
  const sequence = [
    'ArrowUp',
    'ArrowUp',
    'ArrowDown',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'ArrowLeft',
    'ArrowRight',
    'b',
    'a',
  ];
  let pos = 0;
  const onKey = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (key === sequence[pos]) {
      pos++;
      if (pos === sequence.length) {
        pos = 0;
        onTrigger();
      }
    } else {
      pos = key === sequence[0] ? 1 : 0;
    }
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}
