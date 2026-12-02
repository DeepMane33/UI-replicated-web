import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import * as THREE from 'three';
import { HERO_STATS } from '../data/deepData';
import { splitChars, shuffle, initPoke, damp } from '../utils/sweetAnimations';
import { PeelTapeStrip } from './PeelTapeStrip';
import { StickyNote3D } from './StickyNote3D';
import { HandwrittenNote } from './HandwrittenNote';
import { WaveBand } from './WaveBand';
import { Magnetic } from './Magnetic';
import { ArrowDownRight, Play } from 'lucide-react';

interface HeroSectionProps {
  onNavigate: (id: string) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onNavigate }) => {
  const heroRef = useRef<HTMLElement>(null);
  const titleLine1Ref = useRef<HTMLDivElement>(null);
  const titleLine2Ref = useRef<HTMLDivElement>(null);
  const subRef = useRef<HTMLParagraphElement>(null);
  const stampRef = useRef<HTMLDivElement>(null);
  const cardboardRef = useRef<HTMLDivElement>(null);
  const cardboardTextRef = useRef<HTMLHeadingElement>(null);
  const polaroidRef = useRef<HTMLDivElement>(null);
  const tapeCanvasRef = useRef<HTMLCanvasElement>(null);
  const tapeBoxRef = useRef<HTMLDivElement>(null);
  const stripElRef = useRef<HTMLDivElement>(null);

  const [counts, setCounts] = useState<number[]>(HERO_STATS.map(() => 0));
  const [crownPos, setCrownPos] = useState({ x: 0, y: 0 });
  const dragState = useRef<{ active: boolean; sx: number; sy: number; ox: number; oy: number }>({
    active: false,
    sx: 0,
    sy: 0,
    ox: 0,
    oy: 0,
  });

  // Hero Entrance & Letter Poke
  useEffect(() => {
    const hero = heroRef.current;
    const l1 = titleLine1Ref.current;
    const l2 = titleLine2Ref.current;
    const sub = subRef.current;
    const stamp = stampRef.current;
    if (!hero || !l1 || !l2 || !sub || !stamp) return;

    const subChars = splitChars(sub);
    const l1Chars = splitChars(l1, { arc: true });
    const l2Chars = splitChars(l2, { arc: true });
    const allTitleChars = [...subChars, ...l1Chars, ...l2Chars];

    gsap.set(allTitleChars, { yPercent: 135 });
    gsap.set(stamp, { clipPath: 'inset(0 0 100% 0)' });

    let cleanupPoke1 = () => {};
    let cleanupPoke2 = () => {};

    const startIntro = () => {
      gsap.to(shuffle(allTitleChars), {
        yPercent: 0,
        duration: 0.65,
        stagger: 0.022,
        ease: 'power3.out',
        delay: 0.15,
      });

      gsap.to(stamp, {
        clipPath: 'inset(0 0 0% 0)',
        duration: 0.55,
        delay: 0.35,
        ease: 'power2.out',
      });

      // Animate stats counters
      HERO_STATS.forEach((stat, idx) => {
        const obj = { val: 0 };
        gsap.to(obj, {
          val: stat.count,
          duration: 1.4,
          delay: 0.45 + idx * 0.12,
          ease: 'power3.out',
          onUpdate: () => {
            setCounts((prev) => {
              const next = [...prev];
              next[idx] = Math.round(obj.val);
              return next;
            });
          },
        });
      });

      cleanupPoke1 = initPoke(l1, l1Chars);
      cleanupPoke2 = initPoke(l2, l2Chars);
    };

    const onRevealed = () => startIntro();
    window.addEventListener('sweettape:revealed', onRevealed, { once: true });

    // Safety fallback in case preloader already finished
    const fallbackTimer = setTimeout(() => {
      if (!document.documentElement.dataset.loading) {
        startIntro();
      }
    }, 2800);

    return () => {
      window.removeEventListener('sweettape:revealed', onRevealed);
      clearTimeout(fallbackTimer);
      cleanupPoke1();
      cleanupPoke2();
    };
  }, []);

  // Three.js Procedural 3D Tape Roll that spins & unrolls down the page on scroll
  useEffect(() => {
    const box = tapeBoxRef.current;
    const canvas = tapeCanvasRef.current;
    const stripEl = stripElRef.current;
    if (!box || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      return;
    }

    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 50);
    camera.position.z = 2.4;

    const scene = new THREE.Scene();
    const key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(-1.5, 3, 2.5);
    const fill = new THREE.DirectionalLight(0xffffff, 0.55);
    fill.position.set(2.2, 1.5, 1.5);
    scene.add(key, fill, new THREE.AmbientLight(0xffffff, 1.1));

    const yawGroup = new THREE.Group();
    const spinGroup = new THREE.Group();
    yawGroup.add(spinGroup);
    scene.add(yawGroup);

    // Build realistic 3D masking tape roll geometry
    const outerRadius = 0.56;
    const innerRadius = 0.28;
    const width = 0.42;

    const ringShape = new THREE.Shape();
    ringShape.absarc(0, 0, outerRadius, 0, Math.PI * 2, false);
    const holePath = new THREE.Path();
    holePath.absarc(0, 0, innerRadius, 0, Math.PI * 2, true);
    ringShape.holes.push(holePath);

    const tapeGeo = new THREE.ExtrudeGeometry(ringShape, {
      depth: width,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 3,
      curveSegments: 48,
    });
    tapeGeo.center();

    const tapeMat = new THREE.MeshStandardMaterial({
      color: 0xf4ebc8,
      roughness: 0.55,
      metalness: 0.02,
    });
    const tapeMesh = new THREE.Mesh(tapeGeo, tapeMat);
    tapeMesh.rotation.y = Math.PI / 2;
    spinGroup.add(tapeMesh);

    // Inner cardboard core ring
    const coreGeo = new THREE.CylinderGeometry(
      innerRadius,
      innerRadius,
      width + 0.01,
      40,
      1,
      true
    );
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xa4743e,
      roughness: 0.9,
      side: THREE.DoubleSide,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.rotation.z = Math.PI / 2;
    spinGroup.add(coreMesh);

    // Subtle lime core label inside
    const labelGeo = new THREE.CylinderGeometry(
      innerRadius - 0.005,
      innerRadius - 0.005,
      width * 0.6,
      36,
      1,
      true
    );
    const labelMat = new THREE.MeshStandardMaterial({
      color: 0x034102,
      roughness: 0.7,
      side: THREE.DoubleSide,
    });
    const labelMesh = new THREE.Mesh(labelGeo, labelMat);
    labelMesh.rotation.z = Math.PI / 2;
    spinGroup.add(labelMesh);

    const fit = () => {
      const size = Math.min(box.clientWidth || 240, 260);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(size, size, false);
      camera.aspect = 1;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    fit();

    let mx = 0;
    let my = 0;
    let yawOff = 0;
    let tiltX = 0;
    let tiltZ = 0;
    let rolled = 0;
    let t = 0;
    let rafId = 0;
    let lastTime = performance.now();

    const onPointerMove = (e: PointerEvent) => {
      mx = (e.clientX / window.innerWidth) * 2 - 1;
      my = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onPointerMove);

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      t += dt;

      const boxRect = box.getBoundingClientRect();
      const scrollProgress = gsap.utils.clamp(
        0,
        1,
        (window.innerHeight * 0.75 - boxRect.top) / 420
      );

      const targetYaw = 0.62 + scrollProgress * 0.5 + 0.16 * mx + 0.04 * Math.sin(t * 1.1);
      const targetTX = 0.24 + 0.08 * my + 0.03 * Math.cos(t * 1.5);
      const targetTZ = -0.06 * mx;

      yawOff = damp(yawOff, targetYaw, 4, dt);
      tiltX = damp(tiltX, targetTX, 4, dt);
      tiltZ = damp(tiltZ, targetTZ, 4, dt);
      rolled = damp(rolled, scrollProgress * Math.PI * 2.4, 5, dt);

      yawGroup.rotation.set(tiltX, yawOff, tiltZ);
      spinGroup.rotation.x = rolled;

      if (stripEl) {
        const stripHeight = Math.round(scrollProgress * 220);
        stripEl.style.height = `${stripHeight}px`;
        stripEl.style.opacity = String(0.35 + scrollProgress * 0.55);
      }

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      tapeGeo.dispose();
      tapeMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      labelGeo.dispose();
      labelMat.dispose();
      renderer.dispose();
    };
  }, []);

  // Cardboard Scroll-Scrubbed Headline & Polaroid Parallax
  useEffect(() => {
    const h2 = cardboardTextRef.current;
    const polaroid = polaroidRef.current;
    if (!h2) return;

    const words = (h2.textContent || '').trim().split(/\s+/);
    h2.setAttribute('aria-label', words.join(' '));
    h2.textContent = '';

    const chars: HTMLElement[] = [];
    words.forEach((w) => {
      const span = document.createElement('span');
      span.className = 'inline-block whitespace-nowrap mr-[0.26em]';
      span.textContent = w;
      h2.append(span);
      chars.push(...splitChars(span));
    });

    gsap.set(chars, { yPercent: 130 });

    const tl = gsap.timeline({ paused: true });
    chars.forEach((c, idx) => {
      tl.to(
        c,
        { yPercent: 0, duration: 0.55, ease: 'power3.out' },
        (idx / chars.length) * 0.75 + Math.random() * 0.15
      );
    });

    let best = 0;
    let gy = 0;
    const tick = () => {
      const r = h2.getBoundingClientRect();
      const H = window.innerHeight;
      const p = gsap.utils.clamp(0, 1, (0.9 * H - r.top) / (r.height + 0.25 * H));
      if (p > best) {
        best = p;
        tl.progress(p);
      }

      if (polaroid) {
        const pr = polaroid.getBoundingClientRect();
        const target = (H / 2 - (pr.top - gy + pr.height / 2)) * -0.1;
        gy = damp(gy, target, 8, 1 / 60);
        polaroid.style.transform = `translate3d(0, ${gy}px, 0) rotate(-4deg)`;
      }
    };

    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      tl.kill();
    };
  }, []);

  // Draggable Vintage Crown Sticker handlers
  const handleCrownDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragState.current = {
      active: true,
      sx: e.clientX,
      sy: e.clientY,
      ox: crownPos.x,
      oy: crownPos.y,
    };
  };

  const handleCrownMove = (e: React.PointerEvent) => {
    if (!dragState.current.active) return;
    setCrownPos({
      x: dragState.current.ox + (e.clientX - dragState.current.sx),
      y: dragState.current.oy + (e.clientY - dragState.current.sy),
    });
  };

  const handleCrownUp = () => {
    dragState.current.active = false;
  };

  return (
    <section
      id="home"
      ref={heroRef}
      className="relative bg-[#b6fe00] text-[#013900] paper-overlay arc-cut pt-24 pb-28 sm:pb-36 overflow-hidden"
    >
      <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
        {/* Top Row: Eyebrow + Perforated Corner Stamp */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-10 sm:mb-14">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#034102] text-[#b6fe00] text-xs font-mono-code tracking-widest uppercase">
              <span className="w-2 h-2 rounded-full bg-[#b6fe00] animate-pulse" />
              <span>PERSONAL ARCHIVE // CODE · CRAFT · FREEDOM</span>
            </div>
            <p
              ref={subRef}
              className="font-display text-xl sm:text-2xl tracking-wider text-[#034102]/90"
            >
              STICK WITH CODE, RHYTHM &amp; ANIME
            </p>
          </div>

          {/* SweetTape Corner Stamp Badge with Deep Mane Counters */}
          <div
            ref={stampRef}
            className="corner-stamp self-start md:self-auto px-5 py-4 rounded-sm max-w-xs w-full sm:w-auto rotate-1"
          >
            <div className="text-[11px] font-mono-code uppercase tracking-widest opacity-60 mb-2 border-b border-[#013900]/15 pb-1 flex justify-between">
              <span>ARCHIVE INDEX</span>
              <span>DEEP33M</span>
            </div>
            <ul className="space-y-1 text-sm font-mono-code font-medium">
              {HERO_STATS.map((stat, idx) => (
                <li key={stat.label} className="flex items-center justify-between gap-4">
                  <span className="text-[#034102]/70">✓ {stat.label}</span>
                  <span className="font-bold text-[#013900]">
                    {counts[idx]}
                    {stat.suffix ?? ''}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Giant Arched Display Headline + Draggable Crown Sticker */}
        <div className="relative text-center my-4 sm:my-8">
          <div
            ref={titleLine1Ref}
            data-cursor="POKE"
            className="arc-line font-display font-bold text-[12vw] sm:text-[9.5vw] lg:text-[8.2vw] leading-[0.86] tracking-[-0.03em] text-[#013900] select-none"
            style={{ '--arc-drop': '1.1vw', '--arc-tilt': '6deg' } as React.CSSProperties}
          >
            DEEP33M
          </div>
          <div
            ref={titleLine2Ref}
            className="arc-line font-display font-bold text-[15vw] sm:text-[12vw] lg:text-[10.8vw] leading-[0.82] tracking-[-0.03em] text-[#034102] select-none mt-1"
            style={{ '--arc-drop': '1.4vw', '--arc-tilt': '7.5deg' } as React.CSSProperties}
          >
            DEEP MANE
          </div>

          {/* Draggable Crown Sticker */}
          <div
            onPointerDown={handleCrownDown}
            onPointerMove={handleCrownMove}
            onPointerUp={handleCrownUp}
            data-cursor="DRAG"
            style={{
              transform: `translate3d(${crownPos.x}px, ${crownPos.y}px, 0) rotate(-10deg)`,
            }}
            title="Drag sticker!"
            className="hidden sm:flex flex-col items-center absolute -top-6 right-[6%] lg:right-[11%] w-28 sm:w-32 cursor-grab active:cursor-grabbing z-20 group"
          >
            <div className="relative p-1.5 bg-[#f4f3ef] rounded-2xl shadow-xl border-2 border-[#013900]/15 transition-transform group-hover:scale-105">
              <PeelTapeStrip
                kind="masking"
                mode="reveal"
                dir={90}
                from={0.55}
                className="absolute -top-3 left-1/2 -translate-x-1/2 w-16 h-6 rotate-3 z-20"
              />
              <img
                src="/images/crown-sticker.png"
                alt="Vintage ornate crown sticker"
                draggable={false}
                className="w-full h-auto rounded-xl pointer-events-none"
              />
            </div>
            <span className="mt-1 px-2 py-0.5 rounded bg-[#034102] text-[#b6fe00] text-[10px] font-mono-code tracking-wider opacity-80">
              DRAG STICKER
            </span>
          </div>
        </div>

        {/* Magnetic CTA Row */}
        <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-5 my-6 sm:my-8">
          <Magnetic strength={0.35}>
            <button
              type="button"
              data-cursor="EXPLORE"
              onClick={() => onNavigate('projects')}
              className="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#013900] text-[#b6fe00] font-display font-bold text-lg tracking-wider shadow-[0_14px_30px_rgba(1,57,0,0.3)] hover:bg-[#034102] transition-colors cursor-pointer"
            >
              <span>EXPLORE THE ARCHIVE</span>
              <ArrowDownRight className="w-5 h-5 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </button>
          </Magnetic>

          <Magnetic strength={0.35}>
            <button
              type="button"
              data-cursor="JAM"
              onClick={() => onNavigate('soundlab')}
              className="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#f4f3ef] text-[#013900] border-2 border-[#013900] font-display font-bold text-lg tracking-wider shadow-[0_14px_30px_rgba(1,57,0,0.18)] hover:bg-white transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>PLAY SOUND LAB</span>
            </button>
          </Magnetic>
        </div>

        {/* 3D Unrolling Tape Roll + Translucent Strip Connecting to Cardboard */}
        <div className="relative flex flex-col items-center my-4">
          <div
            ref={tapeBoxRef}
            className="relative z-20 w-44 h-44 sm:w-56 sm:h-56 flex items-center justify-center"
          >
            <canvas ref={tapeCanvasRef} className="w-full h-full block" />
          </div>
          <div
            ref={stripElRef}
            className="w-16 sm:w-20 bg-[#f4ebc8]/70 border-x border-[#013900]/15 backdrop-blur-[1px] -mt-8 transition-none shadow-sm"
            style={{ height: 0 }}
          />
        </div>

        {/* Below-the-Fold Scrapbook Collage */}
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mt-4 sm:mt-8">
          {/* Left: Fluttering 3D Sticky Note */}
          <div className="lg:col-span-4 flex flex-col items-center lg:items-start">
            <div className="relative w-64 h-64 sm:w-72 sm:h-72">
              <PeelTapeStrip
                kind="masking"
                mode="scroll"
                dir={90}
                from={0.6}
                className="absolute -top-2 left-1/2 -translate-x-1/2 w-24 h-8 -rotate-2 z-20"
              />
              <StickyNote3D className="w-full h-full drop-shadow-2xl" />
            </div>
<HandwrittenNote
                      lines={['built to feel', 'alive on every', 'single click.']}
                      inkColor="var(--note-ink, #013900)"
                      className="mt-2 ml-4"
                    />
          </div>

          {/* Center: Corrugated Cardboard Cutout with Scroll-Scrubbed Headline */}
          <div className="lg:col-span-5 relative">
            <div
              ref={cardboardRef}
              className="cardboard-box relative rounded-md px-6 py-10 sm:px-9 sm:py-12 -rotate-1"
            >
              <PeelTapeStrip
                kind="masking"
                mode="scroll"
                dir={90}
                from={0.58}
                className="absolute -top-4 left-6 w-28 h-9 -rotate-6 z-20"
              />
              <PeelTapeStrip
                kind="kraft"
                mode="scroll"
                dir={105}
                from={0.55}
                className="absolute -bottom-4 right-6 w-28 h-9 rotate-6 z-20"
              />

              <div className="text-xs font-mono-code uppercase tracking-widest text-[#3b2308]/70 mb-3">
                // WHO IS DEEP MANE?
              </div>
              <h2
                ref={cardboardTextRef}
                className="font-display font-bold text-3xl sm:text-4xl lg:text-5xl leading-[0.95] text-[#231404] tracking-tight"
              >
                JUST A GUY WHO CODES, PLAYS GUITAR, AND WATCHES TOO MUCH ANIME.
              </h2>
              <p className="mt-4 text-sm sm:text-base font-medium text-[#231404]/80">
                15+ years coding &bull; 100+ anime series completed &bull; building AI systems,
                desktop OSes, and roguelikes that refuse to feel lifeless.
              </p>
            </div>
          </div>

          {/* Right: Parallax Polaroid Card held by Peeling Tape */}
          <div className="lg:col-span-3 flex justify-center">
            <div
              ref={polaroidRef}
              data-cursor="PEEL"
              className="polaroid-card relative w-56 sm:w-64"
            >
              <PeelTapeStrip
                kind="masking"
                mode="scroll"
                dir={90}
                from={0.62}
                className="absolute -top-4 left-1/2 -translate-x-1/2 w-28 h-9 rotate-3 z-20"
              />
              <div className="aspect-[4/4.2] w-full overflow-hidden bg-[#034102]">
                <img
                  src="/images/dev-chrome.jpg"
                  alt="Deep Mane Digital Craft"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="mt-3 flex items-center justify-between text-xs font-note text-[#013900]">
                <span className="text-base font-bold">code &amp; craft</span>
                <span className="font-mono-code text-[10px] opacity-60">#001</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Wavy Scroll-Velocity Tape Ribbon */}
      <div className="relative z-10 mt-10 sm:mt-16">
        <WaveBand />
      </div>
    </section>
  );
};
