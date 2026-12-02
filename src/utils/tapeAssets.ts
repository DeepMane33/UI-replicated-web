// Procedurally renders realistic torn-edge adhesive tape strips as cached Data URLs
// so SweetTape's mirrored-flap `makePeel` animations work cleanly offline/self-contained.

export type TapeKind = 'masking' | 'kraft' | 'black' | 'clear' | 'lime';

const cache: Partial<Record<TapeKind, string>> = {};

const PALETTES: Record<
  TapeKind,
  { base: string; edge: string; grain: string; alpha: number; stripe?: string }
> = {
  masking: {
    base: '#ece3be',
    edge: '#d7cb98',
    grain: 'rgba(130, 110, 60, 0.12)',
    alpha: 0.94,
  },
  kraft: {
    base: '#d4a36a',
    edge: '#b88246',
    grain: 'rgba(92, 54, 18, 0.14)',
    alpha: 0.96,
  },
  black: {
    base: '#242524',
    edge: '#161716',
    grain: 'rgba(255, 255, 255, 0.08)',
    alpha: 0.97,
    stripe: 'rgba(255,255,255,0.05)',
  },
  clear: {
    base: '#eef5ec',
    edge: '#d2e2cf',
    grain: 'rgba(255, 255, 255, 0.25)',
    alpha: 0.45,
  },
  lime: {
    base: '#b6fe00',
    edge: '#96d900',
    grain: 'rgba(1, 57, 0, 0.08)',
    alpha: 0.95,
  },
};

export function getTapeStripUrl(kind: TapeKind = 'masking'): string {
  if (cache[kind]) return cache[kind]!;
  if (typeof document === 'undefined') return '';

  const w = 320;
  const h = 92;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const pal = PALETTES[kind];

  ctx.save();
  ctx.globalAlpha = pal.alpha;

  // Draw tape body with serrated torn left & right edges
  ctx.beginPath();
  const topY = 6;
  const botY = h - 6;
  const leftX = 12;
  const rightX = w - 12;

  ctx.moveTo(leftX, topY);
  // Subtle organic top wave
  for (let x = leftX; x <= rightX; x += 20) {
    ctx.lineTo(x, topY + Math.sin(x * 0.09) * 1.2);
  }
  // Serrated right edge
  const teeth = 11;
  for (let i = 0; i <= teeth; i++) {
    const y = topY + ((botY - topY) * i) / teeth;
    const xOff = i % 2 === 0 ? 5 : -4;
    ctx.lineTo(rightX + xOff, y);
  }
  // Subtle organic bottom wave
  for (let x = rightX; x >= leftX; x -= 20) {
    ctx.lineTo(x, botY + Math.cos(x * 0.08) * 1.2);
  }
  // Serrated left edge
  for (let i = teeth; i >= 0; i--) {
    const y = topY + ((botY - topY) * i) / teeth;
    const xOff = i % 2 === 0 ? -5 : 4;
    ctx.lineTo(leftX + xOff, y);
  }
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, topY, 0, botY);
  grad.addColorStop(0, pal.edge);
  grad.addColorStop(0.12, pal.base);
  grad.addColorStop(0.88, pal.base);
  grad.addColorStop(1, pal.edge);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.clip();

  // Crepe / cloth fiber lines
  ctx.strokeStyle = pal.grain;
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 4) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + ((x % 8) - 4), h);
    ctx.stroke();
  }

  if (pal.stripe) {
    ctx.strokeStyle = pal.stripe;
    for (let y = topY; y < botY; y += 5) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
  }

  // Gloss highlight strip
  const sheen = ctx.createLinearGradient(0, topY, w, botY);
  sheen.addColorStop(0, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.45, 'rgba(255,255,255,0.22)');
  sheen.addColorStop(0.55, 'rgba(255,255,255,0.08)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  ctx.restore();

  const url = canvas.toDataURL('image/png');
  cache[kind] = url;
  return url;
}
