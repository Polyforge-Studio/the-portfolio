import { useEffect, useRef } from 'react';
import { Volume2, VolumeX, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CaseFileIntroProps {
  visible: boolean;
  onEnter: (withAudio: boolean) => void;
}

export function CaseFileIntro({ visible, onEnter }: CaseFileIntroProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let animationId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const drops = Array.from({ length: 90 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      len: 14 + Math.random() * 24,
      speed: 7 + Math.random() * 10,
      alpha: 0.06 + Math.random() * 0.14,
    }));

    const drawFrame = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineWidth = 1;

      for (const drop of drops) {
        ctx.strokeStyle = `rgba(148, 179, 212, ${drop.alpha})`;
        ctx.beginPath();
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - 2.5, drop.y + drop.len);
        ctx.stroke();

        if (!prefersReducedMotion) {
          drop.y += drop.speed;
          drop.x -= 0.7;
          if (drop.y > canvas.height) {
            drop.y = -drop.len;
            drop.x = Math.random() * (canvas.width + 80);
          }
        }
      }

      if (!prefersReducedMotion) {
        animationId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      window.removeEventListener('resize', resize);
      if (animationId) window.cancelAnimationFrame(animationId);
    };
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onEnter(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible, onEnter]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050608] text-[#E6E8EC] overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="case-file-intro-title"
        >
          <canvas
            ref={canvasRef}
            className="absolute inset-0 pointer-events-none"
            aria-hidden="true"
          />
          <div className="noir-grain absolute inset-0" aria-hidden="true" />
          <div className="hud-scanlines absolute inset-0" aria-hidden="true" />
          <div
            className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(28,44,68,0.28),rgba(5,6,8,0.96)_72%)] pointer-events-none"
            aria-hidden="true"
          />

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-xl mx-4 p-8 sm:p-10 bg-[#0B0D12]/90 border border-[#242B38]"
          >
            {/* Tactical corner reticle brackets */}
            <span className="absolute -top-px -left-px w-4 h-4 border-t-2 border-l-2 border-[#A82026]" />
            <span className="absolute -top-px -right-px w-4 h-4 border-t-2 border-r-2 border-[#6E8CA8]" />
            <span className="absolute -bottom-px -left-px w-4 h-4 border-b-2 border-l-2 border-[#6E8CA8]" />
            <span className="absolute -bottom-px -right-px w-4 h-4 border-b-2 border-r-2 border-[#A82026]" />

            <div className="flex items-center justify-between gap-4 text-xs font-mono text-[#8A98AC] tabular-nums pb-4 border-b border-[#1D232E]">
              <span>Case File #01</span>
              <span>3D Design &amp; Interactive Web</span>
            </div>

            <h1
              id="case-file-intro-title"
              className="mt-6 text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08]"
              style={{ textWrap: 'balance' }}
            >
              Case File #01: Aayan JF
            </h1>

            <p className="mt-4 text-sm sm:text-base text-[#A3ADBC] leading-relaxed">
              Interactive WebGL environments, architectural prototypes, and
              hard-surface 3D assets. Step inside the dossier with atmospheric
              rain and noir scoring enabled, or browse silently.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={() => onEnter(true)}
                className="inline-flex items-center justify-center gap-2.5 px-6 py-3 bg-[#A82026] hover:bg-[#BF262D] text-white text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4943A] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Volume2 className="w-4 h-4" />
                <span>Enter Case File</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onEnter(false)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#12161F] hover:bg-[#191F2B] border border-[#2A3342] text-[#C8D0DC] text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E8CA8] cursor-pointer whitespace-nowrap shrink-0"
              >
                <VolumeX className="w-4 h-4 text-[#8A98AC]" />
                <span>Enter Muted</span>
              </button>
            </div>

            <div className="mt-6 pt-4 border-t border-[#1A202B] flex items-center justify-between text-xs text-[#6E7C91]">
              <span>Audio can be toggled anytime in the lower-right HUD</span>
              <span className="font-mono tabular-nums hidden sm:inline">ESC to skip</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
