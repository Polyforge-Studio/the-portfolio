import { ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CaseFileIntroProps {
  visible: boolean;
  onEnter: () => void;
}

const EASE_NOIR = [0.16, 1, 0.3, 1] as const;

export function CaseFileIntro({ visible, onEnter }: CaseFileIntroProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: { duration: 0.8, delay: 0.14, ease: [0.22, 1, 0.36, 1] },
          }}
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#05070a] text-[#f4f7fb] overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby="case-file-intro-title"
        >
          {/* Ambient Vignette Pulse & Atmospheric Light Sweep */}
          <div
            className="noir-vignette-pulse absolute inset-0 bg-[radial-gradient(circle_at_35%_28%,rgba(92,138,184,0.2),transparent_50%),radial-gradient(circle_at_72%_76%,rgba(184,41,47,0.16),transparent_48%)] pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="noir-light-sweep absolute inset-y-0 left-0 w-[42vw] bg-gradient-to-r from-transparent via-[rgba(180,210,240,0.06)] to-transparent pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_38%,rgba(3,4,7,0.92)_100%)] pointer-events-none"
            aria-hidden="true"
          />

          {/* Subtle Full-Viewport Editorial Grid Lines */}
          <div
            className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-px bg-[rgba(165,195,225,0.07)] pointer-events-none"
            aria-hidden="true"
          />
          <div
            className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-px bg-[rgba(165,195,225,0.05)] pointer-events-none hidden sm:block"
            aria-hidden="true"
          />

          {/* Camera Dolly-In Container on Exit */}
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.985 }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              transition: { duration: 0.65, ease: EASE_NOIR },
            }}
            exit={{
              opacity: 0,
              scale: 1.14,
              filter: 'blur(6px)',
              transition: { duration: 0.68, ease: [0.22, 1, 0.36, 1] },
            }}
            className="relative z-10 w-full max-w-3xl mx-4 sm:mx-6 bg-[#090c12]/90 backdrop-blur-md border border-[rgba(185,210,235,0.22)] shadow-[0_40px_110px_rgba(0,0,0,0.95)]"
          >
            {/* Sharp Tactical Reticle Corner Brackets */}
            <span
              className="absolute -top-px -left-px w-6 h-6 border-t-2 border-l-2 border-[#b8292f] pointer-events-none"
              aria-hidden="true"
            />
            <span
              className="absolute -top-px -right-px w-6 h-6 border-t-2 border-r-2 border-[#5c8ab8] pointer-events-none"
              aria-hidden="true"
            />
            <span
              className="absolute -bottom-px -left-px w-6 h-6 border-b-2 border-l-2 border-[#5c8ab8] pointer-events-none"
              aria-hidden="true"
            />
            <span
              className="absolute -bottom-px -right-px w-6 h-6 border-b-2 border-r-2 border-[#b8292f] pointer-events-none"
              aria-hidden="true"
            />

            {/* Top Index Header */}
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: EASE_NOIR }}
              className="px-7 sm:px-11 py-4 border-b border-[rgba(165,195,225,0.16)] bg-[#0d121b] flex items-center justify-between gap-4 text-xs font-mono tracking-[0.16em] uppercase tabular-nums"
            >
              <span className="text-white font-semibold">
                Case File <span className="text-[#b8292f]">#01</span>
              </span>
              <span className="text-[#9bb1c9]">3D Design &amp; Interactive Web</span>
            </motion.div>

            {/* Kinetic High-Contrast Editorial Body */}
            <div className="px-7 sm:px-11 py-10 sm:py-14">
              <div className="pl-5 sm:pl-6 border-l-4 border-[#b8292f]">
                <div className="overflow-hidden">
                  <motion.p
                    initial={{ y: '110%', opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.55, delay: 0.16, ease: EASE_NOIR }}
                    className="text-xs font-mono uppercase tracking-[0.24em] text-[#73a7db]"
                  >
                    3D Design · Interactive Web
                  </motion.p>
                </div>

                <h1
                  id="case-file-intro-title"
                  className="mt-2.5 font-display text-5xl sm:text-7xl font-bold tracking-tight text-white leading-[0.95]"
                  style={{ textWrap: 'balance' }}
                >
                  <span className="block overflow-hidden">
                    <motion.span
                      initial={{ y: '105%', opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ duration: 0.65, delay: 0.24, ease: EASE_NOIR }}
                      className="block"
                    >
                      Aayan JF
                    </motion.span>
                  </span>
                  <span className="block overflow-hidden mt-1">
                    <motion.span
                      initial={{ y: '105%', opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{ duration: 0.65, delay: 0.34, ease: EASE_NOIR }}
                      className="block text-[#c8d5e3] text-2xl sm:text-4xl font-semibold tracking-normal"
                    >
                      Case File #01
                    </motion.span>
                  </span>
                </h1>
              </div>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.44, ease: EASE_NOIR }}
                className="mt-7 text-sm sm:text-base text-[#b9c7d8] leading-relaxed max-w-xl"
              >
                Real-time WebGL environments, architectural prototypes, and
                hard-surface 3D models.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.54, ease: EASE_NOIR }}
                className="mt-9"
              >
                <button
                  type="button"
                  onClick={onEnter}
                  className="group relative inline-flex items-center justify-center gap-3 px-8 py-3.5 bg-[#b8292f] hover:bg-[#d33138] text-white text-sm font-semibold tracking-wider uppercase transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c8ab8] cursor-pointer whitespace-nowrap shrink-0 shadow-[0_10px_30px_rgba(184,41,47,0.28)] hover:shadow-[0_14px_36px_rgba(184,41,47,0.42)]"
                >
                  <span>Enter Case File</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </button>
              </motion.div>
            </div>

            {/* Bottom Architectural Metadata Strip */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.62, ease: EASE_NOIR }}
              className="grid grid-cols-3 border-t border-[rgba(165,195,225,0.16)] bg-[#070a0f] text-xs"
            >
              <div className="px-5 sm:px-8 py-3.5 border-r border-[rgba(165,195,225,0.14)]">
                <span className="block font-mono text-[10px] uppercase tracking-wider text-[#7e93aa]">
                  Role
                </span>
                <span className="mt-0.5 block font-medium text-[#e6edf5] truncate">
                  3D &amp; Web Dev
                </span>
              </div>
              <div className="px-5 sm:px-8 py-3.5 border-r border-[rgba(165,195,225,0.14)]">
                <span className="block font-mono text-[10px] uppercase tracking-wider text-[#7e93aa]">
                  Pipeline
                </span>
                <span className="mt-0.5 block font-medium text-[#e6edf5] truncate">
                  Blender · Three.js
                </span>
              </div>
              <div className="px-5 sm:px-8 py-3.5">
                <span className="block font-mono text-[10px] uppercase tracking-wider text-[#7e93aa]">
                  Viewport
                </span>
                <span className="mt-0.5 block font-medium text-[#e6edf5] truncate">
                  Interactive 3D
                </span>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
