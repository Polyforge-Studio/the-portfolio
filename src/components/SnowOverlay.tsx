import { useEffect, useRef } from 'react';

interface AtmosphericParticle {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  opacity: number;
  swayOffset: number;
  swaySpeed: number;
  isWarmAsh: boolean;
}

/**
 * Full-screen lightweight HTML5 canvas overlay rendering slow-drifting ash,
 * winter snow, and fine dust particles at varied depths and opacities.
 * Positioned above the dark backdrop and entry curtain (pointer-events-none)
 * so the scene remains continuously alive while staying behind modals.
 */
export function SnowOverlay() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const particleCount = Math.min(140, Math.max(70, Math.floor(width / 12)));
    const particles: AtmosphericParticle[] = Array.from(
      { length: particleCount },
      () => {
        const depth = Math.random(); // 0 = distant dust, 1 = foreground flake/ash
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          radius: 0.65 + depth * 1.85,
          speedY: 0.35 + depth * 1.15,
          speedX: -0.18 - depth * 0.45,
          opacity: 0.1 + depth * 0.38,
          swayOffset: Math.random() * Math.PI * 2,
          swaySpeed: 0.006 + Math.random() * 0.012,
          isWarmAsh: Math.random() < 0.08,
        };
      }
    );

    let tick = 0;
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      tick += 1;

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        ctx.fillStyle = p.isWarmAsh
          ? `rgba(218, 175, 178, ${p.opacity * 0.8})`
          : `rgba(216, 232, 248, ${p.opacity})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();

        if (!prefersReducedMotion) {
          p.y += p.speedY;
          p.x += p.speedX + Math.sin(tick * p.swaySpeed + p.swayOffset) * 0.28;

          if (p.y > height + 8) {
            p.y = -8;
            p.x = Math.random() * (width + 100);
          }
          if (p.x < -12) {
            p.x = width + 8;
          } else if (p.x > width + 12) {
            p.x = -8;
          }
        }
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none z-[45]"
    />
  );
}
