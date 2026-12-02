import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Matter from 'matter-js';
import { SOCIAL_LINKS } from '../data/deepData';
import { splitChars, shuffle, initPoke } from '../utils/sweetAnimations';
import { soundEngine } from '../utils/sound';

gsap.registerPlugin(ScrollTrigger);

interface BallSpec {
  label: string;
  sub: string;
  bg: string;
  fg: string;
  href?: string;
  d: number;
  x: number;
  y: number;
}

const BALL_SPECS: BallSpec[] = [
  { label: 'GH', sub: 'GITHUB', bg: '#b6fe00', fg: '#013900', href: 'https://github.com/DeepMane33', d: 15, x: 10, y: 18 },
  { label: 'NERO', sub: '7 BRAINS', bg: '#fa8005', fg: '#013900', d: 15.5, x: 24, y: 34 },
  { label: 'X', sub: 'TWITTER', bg: '#50CBFF', fg: '#013900', href: 'https://twitter.com/DeepMane33', d: 14, x: 65, y: 35 },
  { label: 'MAIL', sub: 'SAY HI', bg: '#b6fe00', fg: '#013900', href: 'mailto:deepmmane222@gmail.com', d: 15, x: 89, y: 36 },
  { label: 'IN', sub: 'LINKEDIN', bg: '#FF7B5F', fg: '#013900', href: 'https://linkedin.com/in/deepmane', d: 11.5, x: 80, y: 20 },
  { label: 'STRAT', sub: 'FENDER', bg: '#F7D000', fg: '#013900', d: 11.5, x: 92, y: 18 },
  { label: '1PC', sub: 'FREEDOM', bg: '#f4f3ef', fg: '#013900', d: 12, x: 40, y: 36 },
];

export const PhysicsFooter: React.FC = () => {
  const footerRef = useRef<HTMLElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const ballRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const footer = footerRef.current;
    const head = headRef.current;
    const box = boxRef.current;
    if (!footer || !head || !box) return;

    // 1. Split rolling links & arched headline
    const linkChars = Array.from(
      footer.querySelectorAll<HTMLElement>('.footer-link-label')
    ).flatMap((el) => splitChars(el, { indexVar: true }));

    const headLines = Array.from(head.querySelectorAll<HTMLElement>('.arc-line'));
    const headChars = headLines.flatMap((line) => splitChars(line, { arc: true }));
    const dots = Array.from(footer.querySelectorAll<HTMLElement>('.footer-link-dot'));

    gsap.set([...linkChars, ...headChars], { yPercent: 130 });
    gsap.set(dots, { scale: 0 });

    let cleanupPoke = () => {};
    const st = ScrollTrigger.create({
      trigger: footer,
      start: 'top 80%',
      once: true,
      onEnter: () => {
        gsap
          .timeline({
            onComplete: () => {
              cleanupPoke = initPoke(head, headChars);
            },
          })
          .to(
            shuffle(linkChars),
            { yPercent: 0, duration: 0.6, stagger: 0.015, ease: 'power3.out' },
            0
          )
          .to(
            shuffle(headChars),
            { yPercent: 0, duration: 0.62, stagger: 0.024, ease: 'power3.out' },
            0.2
          )
          .to(
            dots,
            { scale: 1, duration: 0.5, stagger: 0.06, ease: 'back.out(2.2)' },
            0.28
          );
      },
    });

    // 2. Matter.js 2D Physics World
    const { Engine, Bodies, Body, Composite, Constraint, Events, Sleeping } = Matter;
    const els = ballRefs.current.filter((b): b is HTMLButtonElement => Boolean(b));

    let worldCleanup = () => {};

    const buildWorld = () => {
      const vw = Math.max(window.innerWidth / 100, 6);
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (!w || !h) return () => {};

      const engine = Engine.create({ enableSleeping: true });
      engine.gravity.y = 1;
      engine.gravity.scale = (60 * vw) / 1e6;

      const T = 20 * vw;
      const floorY = h - 2.6 * vw;

      const makeWall = (x: number, y: number, ww: number, hh: number, side = false) =>
        Bodies.rectangle(x, y, ww, hh, {
          isStatic: true,
          restitution: 0.36,
          friction: side ? 0 : 0.16,
          ...(side ? { collisionFilter: { category: 2, mask: -1, group: 0 } } : {}),
        });

      Composite.add(engine.world, [
        makeWall(w / 2, -T / 2, w + 2 * T, T),
        makeWall(w / 2, floorY + T / 2, w + 2 * T, T),
        makeWall(-2 * vw - T / 2, h / 2, T, h * 3, true),
        makeWall(w + 2 * vw + T / 2, h / 2, T, h * 3, true),
      ]);

      interface BallState {
        el: HTMLButtonElement;
        spec: BallSpec;
        r: number;
        home: { x: number; y: number };
        side: number;
        body: Matter.Body | null;
        armed: boolean;
        releaseAt: number;
        f: number;
      }

      const balls: BallState[] = els.map((el, idx) => {
        el.style.transform = '';
        const r = el.offsetWidth / 2;
        const home = { x: el.offsetLeft + r, y: el.offsetTop + r };
        return {
          el,
          spec: BALL_SPECS[idx],
          r,
          home,
          side: home.x < w / 2 ? -1 : 1,
          body: null,
          armed: false,
          releaseAt: 0,
          f: 0,
        };
      });

      const left = balls.filter((b) => b.side < 0);
      const right = balls.filter((b) => b.side > 0);
      const order: BallState[] = [];
      for (let i = 0; i < Math.max(left.length, right.length); i++) {
        if (left[i]) order.push(left[i]);
        if (right[i]) order.push(right[i]);
      }
      order.forEach((b, f) => {
        b.releaseAt = f * 0.22;
        b.f = f;
      });

      let clock = 0;
      let visible = false;
      let drag: Matter.Constraint | null = null;
      let lastPop = 0;
      let lastPtr: { x: number; y: number } | null = null;
      let dragMoved = 0;

      const releaseBall = (b: BallState) => {
        const n = Math.max(2, order.length);
        const y = gsap.utils.clamp(
          b.r + 0.5 * vw,
          floorY - b.r,
          7 * vw + (1 - b.f / (n - 1)) * 8 * vw
        );
        const x = b.side < 0 ? -(3 * vw + b.r) : w + 3 * vw + b.r;
        const body = Bodies.circle(x, y, b.r, {
          restitution: 0.38,
          friction: 0.16,
          frictionAir: 0.004,
          density: 0.001,
          collisionFilter: { category: 1, mask: ~2, group: 0 },
        });
        b.body = body;
        Composite.add(engine.world, body);
        Body.setVelocity(body, { x: (-b.side * 52 * vw) / 60, y: (6 * vw) / 60 });
        Body.setAngularVelocity(body, (-b.side * 5) / 60);
      };

      Events.on(engine, 'collisionStart', (e) => {
        const now = performance.now();
        for (const pair of e.pairs) {
          const { bodyA: a, bodyB: c } = pair;
          const normal = pair.collision.normal;
          const rel =
            (a.velocity.x - c.velocity.x) * normal.x +
            (a.velocity.y - c.velocity.y) * normal.y;
          const v = (Math.abs(rel) * 60) / vw;
          if (v > 12 && now - lastPop > 95) {
            lastPop = now;
            soundEngine.playPop(Math.min((v - 12) / 55, 1));
          }
        }
      });

      const tick = (_: number, dtMs: number) => {
        if (!visible) return;
        const dt = Math.min(dtMs, 1000 / 60);
        clock += dt / 1000;
        const maxV = (85 * vw) / 60;

        for (const b of balls) {
          if (!b.body) {
            if (clock >= b.releaseAt) releaseBall(b);
            continue;
          }
          const body = b.body;
          if (!b.armed) {
            Body.applyForce(body, body.position, {
              x: ((-b.side * 90 * vw * vw) / 1e6) * body.mass,
              y: 0,
            });
            if (body.position.x - b.r > -2 * vw && body.position.x + b.r < w + 2 * vw) {
              b.armed = true;
              body.collisionFilter.mask = -1;
            }
          }
          const s = Math.hypot(body.velocity.x, body.velocity.y);
          if (s > maxV) {
            Body.setVelocity(body, {
              x: (body.velocity.x / s) * maxV,
              y: (body.velocity.y / s) * maxV,
            });
          }
          if (drag?.bodyB === body) {
            Body.setAngularVelocity(body, body.angularVelocity * 0.9);
          }
        }

        Engine.update(engine, dt);

        for (const b of balls) {
          if (!b.body) continue;
          const p = b.body.position;
          b.el.style.transform = `translate3d(${p.x - b.home.x}px, ${
            p.y - b.home.y
          }px, 0) rotate(${b.body.angle}rad)`;
        }
      };

      gsap.ticker.add(tick);

      const io = new IntersectionObserver(
        ([entry]) => {
          visible = entry.isIntersecting;
        },
        { threshold: 0.15 }
      );
      io.observe(box);

      const local = (e: PointerEvent) => {
        const r = box.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      };

      const onMove = (e: PointerEvent) => {
        const p = local(e);
        if (drag) {
          drag.pointA = p;
          dragMoved += Math.hypot(e.movementX, e.movementY);
        }
        if (lastPtr && p.x > -7 * vw && p.x < w + 7 * vw && p.y > -7 * vw && p.y < h + 7 * vw) {
          const mx = p.x - lastPtr.x;
          const my = p.y - lastPtr.y;
          const m = Math.min(Math.hypot(mx, my), 60);
          if (m >= 0.5) {
            const unit = (Math.PI * (9 * vw) ** 2 * 0.001 * vw) / 1e6;
            for (const b of balls) {
              if (!b.body || b.body === drag?.bodyB) continue;
              const dx = b.body.position.x - p.x;
              const dy = b.body.position.y - p.y;
              const dist = Math.hypot(dx, dy);
              const gap = dist - b.r;
              if (gap > 5 * vw || dist < 0.001) continue;
              const k = 1 - Math.max(gap, 0) / (5 * vw);
              const nx = dx / dist;
              const ny = dy / dist;
              const push = 200 * unit * k * (m / 60);
              const along = 70 * unit * k;
              Sleeping.set(b.body, false);
              Body.applyForce(
                b.body,
                { x: b.body.position.x - nx * b.r, y: b.body.position.y - ny * b.r },
                { x: nx * push + (mx / m) * along, y: ny * push + (my / m) * along }
              );
            }
          }
        }
        lastPtr = p;
      };

      const onDown = (e: PointerEvent) => {
        if (e.button !== 0) return;
        const p = local(e);
        const b = balls.find(
          (ball) =>
            ball.body &&
            Math.hypot(ball.body.position.x - p.x, ball.body.position.y - p.y) < ball.r
        );
        if (!b || !b.body) return;
        e.preventDefault();
        const off = { x: p.x - b.body.position.x, y: p.y - b.body.position.y };
        const c = Math.cos(-b.body.angle);
        const s = Math.sin(-b.body.angle);
        drag = Constraint.create({
          pointA: p,
          bodyB: b.body,
          length: 0,
          stiffness: 0.06,
          damping: 0.08,
          pointB: {
            x: (off.x * c - off.y * s) * 0.34,
            y: (off.x * s + off.y * c) * 0.34,
          },
        });
        dragMoved = 0;
        Composite.add(engine.world, drag);
      };

      const onUp = () => {
        if (drag) {
          Composite.remove(engine.world, drag);
          drag = null;
        }
      };

      const onClick = (e: MouseEvent) => {
        if (dragMoved > 6) {
          e.preventDefault();
          e.stopPropagation();
          dragMoved = 0;
        }
      };

      window.addEventListener('pointermove', onMove);
      box.addEventListener('pointerdown', onDown);
      window.addEventListener('pointerup', onUp);
      box.addEventListener('click', onClick, true);

      return () => {
        gsap.ticker.remove(tick);
        io.disconnect();
        window.removeEventListener('pointermove', onMove);
        box.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointerup', onUp);
        box.removeEventListener('click', onClick, true);
        Engine.clear(engine);
      };
    };

    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      worldCleanup = buildWorld();
    }

    let resizeTimer: number | undefined;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        worldCleanup();
        worldCleanup = buildWorld();
      }, 220);
    };
    window.addEventListener('resize', onResize);

    return () => {
      st.kill();
      cleanupPoke();
      worldCleanup();
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <footer id="contact" ref={footerRef} className="site-footer paper-overlay">
      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pt-10">
        {/* Rolling Footer Navigation Links */}
        <nav aria-label="Social links" className="mb-10">
          <ul className="grid grid-cols-2 sm:grid-cols-4 gap-6 list-none p-0 m-0">
            {SOCIAL_LINKS.map((link) => (
              <li key={link.label} className="flex justify-center">
                <a
                  href={link.href}
                  target={link.href.startsWith('http') ? '_blank' : undefined}
                  rel={link.href.startsWith('http') ? 'noreferrer' : undefined}
                  className="footer-link text-3xl sm:text-4xl lg:text-5xl text-[#b6fe00]"
                >
                  <span className="footer-link-label">{link.label}</span>
                  <span className="footer-link-dot" />
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Giant Arched Headline + Physics Bouncing Balls Box */}
        <div
          ref={boxRef}
          className="relative h-[420px] sm:h-[520px] lg:h-[580px] overflow-hidden select-none"
        >
          <div className="relative z-10 pt-4 text-center pointer-events-none">
            <p className="font-mono-code text-xs tracking-[0.25em] uppercase text-[#b6fe00]/75 mb-3">
              GRAB &amp; THROW THE STICKER DISCS BELOW
            </p>
            <div
              ref={headRef}
              className="font-display font-bold text-[15vw] sm:text-[13vw] lg:text-[11.2vw] leading-[0.82] tracking-[-0.03em] text-[#b6fe00] pointer-events-auto"
              style={{ '--arc-drop': '1vw', '--arc-tilt': '6.5deg' } as React.CSSProperties}
            >
              <div className="arc-line">LET&apos;S MAKE</div>
              <div className="arc-line">IT STICK</div>
            </div>
          </div>

          {/* 7 Physics Bouncing Discs */}
          <div className="absolute inset-0 pointer-events-none">
            {BALL_SPECS.map((ball, idx) => (
              <button
                key={ball.label}
                ref={(el) => {
                  ballRefs.current[idx] = el;
                }}
                type="button"
                data-cursor="THROW"
                onClick={() => {
                  if (ball.href) {
                    window.open(
                      ball.href,
                      ball.href.startsWith('http') ? '_blank' : '_self',
                      'noreferrer'
                    );
                  }
                }}
                style={
                  {
                    '--ball-d': ball.d,
                    '--ball-x': ball.x,
                    '--ball-y': ball.y,
                    backgroundColor: ball.bg,
                    color: ball.fg,
                  } as React.CSSProperties
                }
                className="footer-ball footer-ball--disc border-4 border-[#013900] flex flex-col items-center justify-center text-center"
              >
                <span className="font-display font-bold text-[clamp(14px,2.4vw,32px)] leading-none">
                  {ball.label}
                </span>
                <span className="font-mono-code text-[clamp(7px,0.75vw,11px)] tracking-widest opacity-80 mt-0.5">
                  {ball.sub}
                </span>
              </button>
            ))}
          </div>

          {/* Bottom Legal / Signature Pill */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-40 px-4 py-1.5 rounded-lg bg-[#003500] border border-[#b6fe00]/25 text-[#b6fe00] font-mono-code text-[11px] sm:text-xs whitespace-nowrap">
            DEEP33M // deepmmane222@gmail.com — BUILT WITH JOY &amp; FREEDOM
          </div>
        </div>
      </div>
    </footer>
  );
};
