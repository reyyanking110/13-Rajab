import { useEffect, useRef } from 'react';
import { NOOR_BURST_EVENT, type BurstDetail } from '../../utils/noor';
import './LightCanvas.css';

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  speed: number;
  twinkle: number;
  bokeh?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  rot: number;
  vRot: number;
  color: string;
  kind: 'star' | 'glint';
}

interface Ring {
  x: number;
  y: number;
  r: number;
  maxR: number;
  life: number;
  maxLife: number;
}

const GOLD_PALETTE = ['#fff3c4', '#f7df8e', '#e8c25a', '#d4a437', '#ffefb8', '#e7b84b'];

function makeGlowSprite(size: number, inner: string, mid: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d');
  if (!g) return c;
  const half = size / 2;
  const grad = g.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.28, mid);
  grad.addColorStop(1, 'rgba(255, 200, 80, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

export default function LightCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reduceMotionMql = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = reduceMotionMql.matches;

    const glowSprite = makeGlowSprite(128, 'rgba(255, 248, 214, 1)', 'rgba(238, 188, 68, 0.42)');
    const bokehSprite = makeGlowSprite(256, 'rgba(246, 210, 112, 0.32)', 'rgba(206, 156, 48, 0.12)');

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const motes: Mote[] = [];
    const particles: Particle[] = [];
    const rings: Ring[] = [];

    let pointerActive = false;
    let gx = width / 2;
    let gy = height * 0.35;
    let tx = gx;
    let ty = gy;

    let rafId = 0;
    let running = true;
    let lastTime = performance.now();

    const seedMotes = () => {
      motes.length = 0;
      const area = width * height;
      const moteCount = Math.round(Math.min(82, Math.max(34, area / 20000)));
      for (let i = 0; i < moteCount; i++) {
        motes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.16,
          vy: -(0.12 + Math.random() * 0.38),
          size: 4 + Math.random() * 9,
          alpha: 0.25 + Math.random() * 0.55,
          phase: Math.random() * Math.PI * 2,
          speed: 0.005 + Math.random() * 0.012,
          twinkle: 0.6 + Math.random() * 0.4,
        });
      }
      const bokehCount = width < 700 ? 8 : 14;
      for (let i = 0; i < bokehCount; i++) {
        motes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.09,
          vy: -(0.03 + Math.random() * 0.09),
          size: 70 + Math.random() * 120,
          alpha: 0.16 + Math.random() * 0.22,
          phase: Math.random() * Math.PI * 2,
          speed: 0.002 + Math.random() * 0.004,
          twinkle: 0.5,
          bokeh: true,
        });
      }
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedMotes();
      if (reducedMotion) drawStatic();
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      for (const m of motes) {
        ctx.globalAlpha = m.alpha * 0.55;
        const sprite = m.bokeh ? bokehSprite : glowSprite;
        ctx.drawImage(sprite, m.x - m.size / 2, m.y - m.size / 2, m.size, m.size);
      }
      ctx.globalAlpha = 1;
    };

    const spawnBurst = (bx: number, by: number, power = 1) => {
      const clampedPower = Math.min(2.2, Math.max(0.4, power));
      if (reducedMotion) {
        rings.push({ x: bx, y: by, r: 8, maxR: 95, life: 1, maxLife: 1 });
        drawStatic();
        drawRingsStatic();
        return;
      }

      const count = Math.round(72 * clampedPower);
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.3 + Math.random() * (7.2 * Math.sqrt(clampedPower));
        const maxLife = 46 + Math.random() * 54;
        particles.push({
          x: bx + (Math.random() - 0.5) * 12,
          y: by + (Math.random() - 0.5) * 12,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          life: maxLife,
          maxLife,
          size: 4 + Math.random() * 11,
          rot: Math.random() * Math.PI,
          vRot: (Math.random() - 0.5) * 0.09,
          color: GOLD_PALETTE[Math.floor(Math.random() * GOLD_PALETTE.length)],
          kind: Math.random() > 0.35 ? 'star' : 'glint',
        });
      }
      // Cap pool so rapid clicks stay silky smooth
      if (particles.length > 560) {
        particles.splice(0, particles.length - 560);
      }
      rings.push({ x: bx, y: by, r: 6, maxR: 170 * Math.min(1.6, clampedPower), life: 1, maxLife: 1 });
      rings.push({ x: bx, y: by, r: 2, maxR: 115 * Math.min(1.6, clampedPower), life: 1, maxLife: 1 });
      // Bloom flash
      particles.push({
        x: bx,
        y: by,
        vx: 0,
        vy: 0,
        life: 28,
        maxLife: 28,
        size: 260 * clampedPower,
        rot: 0,
        vRot: 0,
        color: '#fff2c0',
        kind: 'glint',
      });
      ensureRunning();
    };

    const drawRingsStatic = () => {
      for (const ring of rings) {
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.r + 40, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(232, 195, 98, 0.25)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      rings.length = 0;
    };

    const drawStar = (p: Particle) => {
      const s = p.size;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? s : s * 0.3;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.restore();
    };

    const frame = (now: number) => {
      rafId = 0;
      if (!running) return;
      const dt = Math.min(2.4, Math.max(0.3, (now - lastTime) / 16.67));
      lastTime = now;

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      // Soft lantern pointer aura
      if (pointerActive) {
        gx += (tx - gx) * 0.085 * dt;
        gy += (ty - gy) * 0.085 * dt;
        const pulse = 1 + Math.sin(now * 0.0016) * 0.08;
        const auraSize = 520 * pulse;
        ctx.globalAlpha = 0.3;
        ctx.drawImage(bokehSprite, gx - auraSize / 2, gy - auraSize / 2, auraSize, auraSize);
      }

      // Ambient motes
      for (const m of motes) {
        m.phase += m.speed * dt;
        m.x += (m.vx + Math.sin(m.phase) * 0.18) * dt;
        m.y += m.vy * dt;

        if (m.y < -m.size) {
          m.y = height + m.size;
          m.x = Math.random() * width;
        }
        if (m.x < -m.size) m.x = width + m.size;
        if (m.x > width + m.size) m.x = -m.size;

        // Gentle attraction away from pointer aura for lively depth
        if (pointerActive && !m.bokeh) {
          const dx = m.x - gx;
          const dy = m.y - gy;
          const distSq = dx * dx + dy * dy;
          if (distSq < 62500 && distSq > 100) {
            const d = Math.sqrt(distSq);
            m.x += (dx / d) * (250 / d) * dt * 0.5;
            m.y += (dy / d) * (250 / d) * dt * 0.5;
          }
        }

        const tw = 0.65 + 0.35 * Math.sin(m.phase * 2.1);
        ctx.globalAlpha = m.alpha * tw * (m.bokeh ? 0.45 : 0.85);
        const sprite = m.bokeh ? bokehSprite : glowSprite;
        ctx.drawImage(sprite, m.x - m.size / 2, m.y - m.size / 2, m.size, m.size);
      }

      // Celebratory particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        const t = p.life / p.maxLife;
        p.vx *= Math.pow(0.978, dt);
        p.vy = p.vy * Math.pow(0.978, dt) + 0.055 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;

        if (p.size > 80 && p.maxLife <= 30) {
          // Bloom flash sprite
          ctx.globalAlpha = t * 0.75;
          ctx.drawImage(glowSprite, p.x - p.size / 2, p.y - p.size / 2, p.size * t + 20, p.size * t + 20);
        } else {
          ctx.globalAlpha = Math.min(1, t * 1.4);
          // Tiny warm halo under bright stars
          ctx.globalAlpha *= 0.35;
          ctx.drawImage(glowSprite, p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
          ctx.globalAlpha = Math.min(1, t * 1.3);
          if (p.kind === 'star') drawStar(p);
          else {
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, Math.max(0.8, p.size * 0.16), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Expanding halo rings
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.life -= 0.025 * dt;
        if (r.life <= 0) {
          rings.splice(i, 1);
          continue;
        }
        const p = 1 - r.life;
        const easeOut = 1 - Math.pow(1 - p, 3);
        const radius = 8 + (r.maxR - 8) * easeOut;
        ctx.globalAlpha = r.life * 0.55;
        ctx.strokeStyle = '#f4d67c';
        ctx.lineWidth = 1.4 * r.life + 0.3;
        ctx.beginPath();
        ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';

      if (particles.length > 0 || rings.length > 0 || motes.length > 0) {
        rafId = window.requestAnimationFrame(frame);
      }
    };

    const ensureRunning = () => {
      if (reducedMotion || document.hidden) return;
      if (!rafId) {
        running = true;
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(frame);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pointerActive = true;
      tx = e.clientX;
      ty = e.clientY;
      if (gx === width / 2 && gy === height * 0.35) {
        gx = tx;
        gy = ty;
      }
      ensureRunning();
    };

    const onPointerLeave = () => {
      pointerActive = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      // Ignore clicks on primary buttons/modal controls unless ambient — modal has its own triggers via buttons
      const target = e.target as HTMLElement | null;
      if (target && target.closest('dialog, [role="dialog"], [data-noor-ignore], .studio-overlay')) return;
      if (target && target.closest('button, a, label, input, textarea, select')) return;
      emitLocalBurst(e.clientX, e.clientY, e.pointerType === 'touch' ? 0.85 : 0.65);
    };

    const emitLocalBurst = (x: number, y: number, power: number) => {
      spawnBurst(x, y, power);
    };

    const onCustomBurst = (e: Event) => {
      const detail = (e as CustomEvent<BurstDetail>).detail || {};
      spawnBurst(
        typeof detail.x === 'number' ? detail.x : window.innerWidth * (0.35 + Math.random() * 0.3),
        typeof detail.y === 'number' ? detail.y : window.innerHeight * (0.35 + Math.random() * 0.25),
        detail.power ?? 1.2,
      );
    };

    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        ensureRunning();
      }
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      if (reducedMotion) {
        running = false;
        if (rafId) window.cancelAnimationFrame(rafId);
        rafId = 0;
        drawStatic();
      } else {
        running = true;
        ensureRunning();
      }
    };

    resize();
    ensureRunning();

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener(NOOR_BURST_EVENT, onCustomBurst as EventListener);
    reduceMotionMql.addEventListener('change', onMotionChange);

    return () => {
      running = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener(NOOR_BURST_EVENT, onCustomBurst as EventListener);
      reduceMotionMql.removeEventListener('change', onMotionChange);
    };
  }, []);

  return <canvas ref={canvasRef} className="light-canvas" aria-hidden="true" />;
}
