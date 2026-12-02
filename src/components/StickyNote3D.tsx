import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { damp } from '../utils/sweetAnimations';

function createNoteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 480;
  const ctx = canvas.getContext('2d')!;

  // Warm sticky-note yellow gradient
  const grad = ctx.createLinearGradient(0, 0, 512, 480);
  grad.addColorStop(0, '#fff382');
  grad.addColorStop(0.75, '#f7e14b');
  grad.addColorStop(1, '#ecd135');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 480);

  // Subtle top adhesive bar
  ctx.fillStyle = 'rgba(205, 178, 25, 0.25)';
  ctx.fillRect(0, 0, 512, 54);

  // Faint ruled lines
  ctx.strokeStyle = 'rgba(1, 57, 0, 0.08)';
  ctx.lineWidth = 2;
  for (let y = 110; y < 440; y += 54) {
    ctx.beginPath();
    ctx.moveTo(36, y);
    ctx.lineTo(476, y);
    ctx.stroke();
  }

  // Handwritten note copy from deep-dev-fawn.vercel.app
  ctx.fillStyle = '#013900';
  ctx.font = 'bold 34px "Nothing You Could Do", cursive, sans-serif';
  const lines = [
    'a personal archive',
    'of code, creativity,',
    'and the pursuit of',
    'freedom.  — deep33m',
  ];
  lines.forEach((line, idx) => {
    ctx.fillText(line, 44, 152 + idx * 62);
  });

  // Little doodle star
  ctx.font = '28px sans-serif';
  ctx.fillText('★', 428, 424);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const StickyNote3D: React.FC<{ className?: string }> = ({ className = '' }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    } catch {
      return;
    }

    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 50);
    const scene = new THREE.Scene();

    const sun = new THREE.DirectionalLight(0xffffff, 1.15);
    sun.position.set(-2, 2.5, 3);
    scene.add(sun, new THREE.AmbientLight(0xffffff, Math.PI * 0.72));

    const geo = new THREE.PlaneGeometry(1, 0.94, 32, 32);
    const rest = geo.attributes.position.array.slice() as Float32Array;
    const mat = new THREE.MeshStandardMaterial({
      map: createNoteTexture(),
      roughness: 0.88,
      side: THREE.DoubleSide,
    });
    const note = new THREE.Mesh(geo, mat);
    scene.add(note);

    const fit = () => {
      const w = wrap.clientWidth || 260;
      const h = wrap.clientHeight || 260;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = (0.94 / 0.68) / 2 / Math.tan(THREE.MathUtils.degToRad(17.5));
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    fit();

    let t = 0;
    let lastY = window.scrollY;
    let vel = 0;
    let gust = 0;
    let rafId = 0;
    let visible = true;
    const ptr = new THREE.Vector2(9, 9);

    const onMove = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      ptr.set(
        (e.clientX - r.left) / r.width - 0.5,
        0.47 - ((e.clientY - r.top) / r.height) * 0.94
      );
    };
    const onLeave = () => ptr.set(9, 9);
    wrap.addEventListener('pointermove', onMove);
    wrap.addEventListener('pointerleave', onLeave);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    io.observe(wrap);

    let lastTime = performance.now();
    const pos = geo.attributes.position;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (!visible) {
        lastTime = now;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      t += dt;

      vel = damp(vel, (window.scrollY - lastY) / Math.max(dt, 1e-3) / 1000, 4, dt);
      lastY = window.scrollY;
      gust = damp(
        gust,
        (Math.sin(t * 0.7) * Math.sin(t * 1.9) > 0.55 ? 1 : 0) + 1.2 * Math.abs(vel),
        2,
        dt
      );

      for (let i = 0; i < pos.count; i++) {
        const x = rest[i * 3];
        const y = rest[i * 3 + 1];
        // Pinned along top edge (y ≈ +0.47)
        const v = Math.max(0, 0.47 - y) / 0.94;
        const pin = v * v;

        const breeze =
          (0.032 + 0.042 * gust) * Math.sin(x * 3.1 - t * 2.3 + y * 1.6) +
          0.022 * Math.cos(y * 4.4 - t * 3.2);
        const scrollCurl = Math.min(0.14, Math.abs(vel) * 0.16) * pin;
        const dPtr = Math.hypot(x - ptr.x, y - ptr.y);
        const poke = dPtr < 0.45 ? (1 - dPtr / 0.45) * 0.12 : 0;

        pos.setZ(i, (breeze + scrollCurl + poke) * pin);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      wrap.removeEventListener('pointermove', onMove);
      wrap.removeEventListener('pointerleave', onLeave);
      geo.dispose();
      mat.map?.dispose();
      mat.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div ref={wrapRef} className={`relative select-none ${className}`}>
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
};
