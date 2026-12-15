import { useEffect, useRef, useState } from 'react';
import {
  X,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
  RotateCcw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { PortfolioProject } from '../types/portfolio';

interface InteractiveViewportModalProps {
  project: PortfolioProject | null;
  projects: PortfolioProject[];
  onClose: () => void;
  onSelectProject: (project: PortfolioProject) => void;
  onOpenAdminForProject: (project: PortfolioProject) => void;
}

type ViewportRenderMode = 'shaded' | 'wireframe' | 'storm';

/**
 * Interactive 3D Geodesic / Tactical Spatial Stage
 * Renders when a project does not yet have a live external URL attached,
 * allowing visitors to immediately orbit, zoom, and inspect real 3D geometry.
 */
function Procedural3DStage({
  project,
  onAttachUrl,
}: {
  project: PortfolioProject;
  onAttachUrl: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [renderMode, setRenderMode] = useState<ViewportRenderMode>('shaded');
  const [autoRotate, setAutoRotate] = useState(true);
  const rotRef = useRef({ yaw: 0.55, pitch: 0.34, zoom: 1 });
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = parent.clientWidth * dpr;
      canvas.height = parent.clientHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // Build geodesic dome hemisphere + hilltop platform vertices
    interface Vec3 {
      x: number;
      y: number;
      z: number;
    }
    const vertices: Vec3[] = [];
    const edges: [number, number][] = [];

    const rings = 6;
    const segments = 18;
    const radius = 135;

    // Generate geodesic dome rings
    for (let r = 0; r <= rings; r += 1) {
      const phi = (r / rings) * (Math.PI / 2);
      const y = -Math.sin(phi) * radius + 35;
      const ringRadius = Math.cos(phi) * radius;

      for (let s = 0; s < segments; s += 1) {
        const theta =
          (s / segments) * Math.PI * 2 + (r % 2 === 1 ? Math.PI / segments : 0);
        vertices.push({
          x: Math.cos(theta) * ringRadius,
          y,
          z: Math.sin(theta) * ringRadius,
        });
      }
    }

    // Connect dome struts
    for (let r = 0; r < rings; r += 1) {
      for (let s = 0; s < segments; s += 1) {
        const curr = r * segments + s;
        const next = r * segments + ((s + 1) % segments);
        const above = (r + 1) * segments + s;
        const aboveAlt =
          (r + 1) * segments + ((s + (r % 2 === 0 ? segments - 1 : 1)) % segments);
        edges.push([curr, next], [curr, above], [curr, aboveAlt]);
      }
    }

    // Add outer terrace deck & plinth ring
    const deckStart = vertices.length;
    const deckRadius = radius * 1.24;
    for (let s = 0; s < segments; s += 1) {
      const theta = (s / segments) * Math.PI * 2;
      vertices.push({
        x: Math.cos(theta) * deckRadius,
        y: 38,
        z: Math.sin(theta) * deckRadius,
      });
    }
    for (let s = 0; s < segments; s += 1) {
      edges.push([deckStart + s, deckStart + ((s + 1) % segments)]);
      edges.push([s, deckStart + s]);
    }

    // Add hilltop terrain contour grid
    const gridStart = vertices.length;
    const gridSize = 6;
    const step = 62;
    for (let gx = -gridSize; gx <= gridSize; gx += 1) {
      for (let gz = -gridSize; gz <= gridSize; gz += 1) {
        const dist = Math.hypot(gx, gz);
        const drop = Math.max(0, dist - 2.6) * 14;
        vertices.push({
          x: gx * step,
          y: 44 + drop,
          z: gz * step,
        });
      }
    }
    const rowLen = gridSize * 2 + 1;
    for (let gx = 0; gx < rowLen; gx += 1) {
      for (let gz = 0; gz < rowLen; gz += 1) {
        const idx = gridStart + gx * rowLen + gz;
        if (gx < rowLen - 1) edges.push([idx, idx + rowLen]);
        if (gz < rowLen - 1) edges.push([idx, idx + 1]);
      }
    }

    // Rain streaks for 'storm' mode
    const rain = Array.from({ length: 70 }, () => ({
      x: Math.random() * 1400,
      y: Math.random() * 800,
      len: 14 + Math.random() * 20,
      speed: 9 + Math.random() * 8,
    }));

    let raf = 0;
    const render = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      // Background atmospheric gradient
      const bgGrad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.45,
        30,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.72
      );
      if (renderMode === 'storm') {
        bgGrad.addColorStop(0, '#162436');
        bgGrad.addColorStop(1, '#05070B');
      } else if (renderMode === 'wireframe') {
        bgGrad.addColorStop(0, '#10151E');
        bgGrad.addColorStop(1, '#060709');
      } else {
        bgGrad.addColorStop(0, '#1A202B');
        bgGrad.addColorStop(1, '#06070A');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      if (autoRotate && !dragRef.current.active) {
        rotRef.current.yaw += 0.004;
      }

      const { yaw, pitch, zoom } = rotRef.current;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);

      const projected = vertices.map((v) => {
        const x1 = v.x * cosY - v.z * sinY;
        const z1 = v.x * sinY + v.z * cosY;
        const y2 = v.y * cosP - z1 * sinP;
        const z2 = v.y * sinP + z1 * cosP;

        const fov = 560 * zoom;
        const depth = fov + z2 + 260;
        const scale = fov / Math.max(depth, 40);
        return {
          x: w * 0.5 + x1 * scale,
          y: h * 0.54 + y2 * scale,
          z: z2,
        };
      });

      // Warm interior core glow for The Dome in shaded & storm modes
      if (renderMode !== 'wireframe') {
        const core = ctx.createRadialGradient(
          w * 0.5,
          h * 0.52,
          4,
          w * 0.5,
          h * 0.52,
          140 * zoom
        );
        core.addColorStop(0, 'rgba(212, 148, 58, 0.34)');
        core.addColorStop(0.55, 'rgba(168, 32, 38, 0.12)');
        core.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = core;
        ctx.fillRect(0, 0, w, h);
      }

      // Draw edges
      for (let i = 0; i < edges.length; i += 1) {
        const [aIdx, bIdx] = edges[i];
        const a = projected[aIdx];
        const b = projected[bIdx];
        const isTerrain = aIdx >= gridStart || bIdx >= gridStart;

        if (isTerrain) {
          ctx.strokeStyle =
            renderMode === 'wireframe'
              ? 'rgba(110, 140, 168, 0.14)'
              : 'rgba(84, 108, 136, 0.18)';
          ctx.lineWidth = 0.8;
        } else if (renderMode === 'wireframe') {
          ctx.strokeStyle = 'rgba(212, 148, 58, 0.72)';
          ctx.lineWidth = 1.1;
        } else if (renderMode === 'storm') {
          ctx.strokeStyle = 'rgba(155, 195, 232, 0.65)';
          ctx.lineWidth = 1.2;
        } else {
          ctx.strokeStyle = 'rgba(232, 200, 142, 0.75)';
          ctx.lineWidth = 1.25;
        }

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Storm rain layer
      if (renderMode === 'storm') {
        ctx.strokeStyle = 'rgba(168, 198, 228, 0.25)';
        ctx.lineWidth = 1;
        for (const drop of rain) {
          ctx.beginPath();
          ctx.moveTo(drop.x % w, drop.y % h);
          ctx.lineTo((drop.x % w) - 3, (drop.y % h) + drop.len);
          ctx.stroke();
          drop.y += drop.speed;
          drop.x -= 1.2;
        }
      }

      raf = window.requestAnimationFrame(render);
    };

    raf = window.requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(raf);
    };
  }, [renderMode, autoRotate]);

  return (
    <div className="relative w-full h-full select-none">
      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          const dx = e.clientX - dragRef.current.lastX;
          const dy = e.clientY - dragRef.current.lastY;
          dragRef.current.lastX = e.clientX;
          dragRef.current.lastY = e.clientY;
          rotRef.current.yaw += dx * 0.008;
          rotRef.current.pitch = Math.max(
            -0.35,
            Math.min(1.1, rotRef.current.pitch + dy * 0.006)
          );
        }}
        onPointerUp={() => {
          dragRef.current.active = false;
        }}
        onWheel={(e) => {
          rotRef.current.zoom = Math.max(
            0.65,
            Math.min(1.85, rotRef.current.zoom - e.deltaY * 0.0008)
          );
        }}
        className="w-full h-full cursor-grab active:cursor-grabbing block"
      />

      {/* Interactive 3D Viewport Controls Overlay */}
      <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1 p-1 bg-[#080A0E]/90 border border-[#252D3D]">
          {(['shaded', 'wireframe', 'storm'] as ViewportRenderMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setRenderMode(mode)}
              className={`px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                renderMode === mode
                  ? 'bg-[#A82026] text-white'
                  : 'text-[#9DA9BA] hover:text-white'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className="px-3 py-1.5 bg-[#080A0E]/90 hover:bg-[#141923] border border-[#252D3D] text-xs text-[#C7D0DD] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {autoRotate ? 'Pause Orbit' : 'Auto Orbit'}
          </button>
          <button
            type="button"
            onClick={() => {
              rotRef.current = { yaw: 0.55, pitch: 0.34, zoom: 1 };
            }}
            className="p-1.5 bg-[#080A0E]/90 hover:bg-[#141923] border border-[#252D3D] text-[#C7D0DD] transition-colors cursor-pointer"
            title="Reset Camera"
            aria-label="Reset 3D camera"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Guidance & Attach Live URL Prompt */}
      <div className="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#080A0E]/90 border border-[#232B3A] px-4 py-3">
        <div className="text-xs text-[#9DA9BA]">
          <span className="text-[#D4943A] font-medium">
            Interactive 3D Fallback Stage
          </span>
          <span className="mx-2" aria-hidden="true">
            ·
          </span>
          <span>
            Drag to orbit and scroll to zoom. Attach a live URL in Studio Admin
            to embed the published app for {project.title}.
          </span>
        </div>
        <button
          type="button"
          onClick={onAttachUrl}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#161B26] hover:bg-[#1F2736] border border-[#2F3A4E] text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#D4943A]" />
          <span>Attach Live URL</span>
        </button>
      </div>
    </div>
  );
}

export function InteractiveViewportModal({
  project,
  projects,
  onClose,
  onSelectProject,
  onOpenAdminForProject,
}: InteractiveViewportModalProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);

  const currentIndex = project
    ? projects.findIndex((p) => p.id === project.id)
    : -1;

  const hasLiveUrl = Boolean(
    project?.liveAppUrl &&
      (project.liveAppUrl.startsWith('http://') ||
        project.liveAppUrl.startsWith('https://') ||
        project.liveAppUrl.startsWith('/'))
  );

  useEffect(() => {
    setIframeLoaded(false);
  }, [project?.id, project?.liveAppUrl]);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight' && projects.length > 1) {
        const next = projects[(currentIndex + 1) % projects.length];
        onSelectProject(next);
      } else if (e.key === 'ArrowLeft' && projects.length > 1) {
        const prev =
          projects[(currentIndex - 1 + projects.length) % projects.length];
        onSelectProject(prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, projects, currentIndex, onClose, onSelectProject]);

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-0 sm:p-4 lg:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="viewport-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className={`relative flex flex-col bg-[#080A0E] border border-[#283142] shadow-2xl overflow-hidden ${
              isFullscreen
                ? 'w-full h-full'
                : 'w-full h-full sm:h-[88vh] sm:max-w-7xl'
            }`}
          >
            {/* Tactical Corner Brackets */}
            <span className="pointer-events-none absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[#A82026] z-20" />
            <span className="pointer-events-none absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[#6E8CA8] z-20" />
            <span className="pointer-events-none absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[#6E8CA8] z-20" />
            <span className="pointer-events-none absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[#A82026] z-20" />

            {/* Modal HUD Header */}
            <div className="px-4 sm:px-6 py-3.5 bg-[#0C0F16] border-b border-[#1E2532] flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-[#8A98AC]">
                  <span className="font-mono text-[#D4943A] tabular-nums">
                    Exhibit {String(Math.max(currentIndex, 0) + 1).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{project.category}</span>
                  <span aria-hidden="true" className="hidden sm:inline">
                    ·
                  </span>
                  <span className="hidden sm:inline truncate">
                    {project.tools.join(' · ')}
                  </span>
                </div>
                <h2
                  id="viewport-modal-title"
                  className="mt-0.5 font-display text-lg sm:text-xl font-bold text-white truncate"
                >
                  {project.title}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {projects.length > 1 && (
                  <div className="flex items-center border border-[#232B3A] bg-[#090B10]">
                    <button
                      type="button"
                      onClick={() =>
                        onSelectProject(
                          projects[
                            (currentIndex - 1 + projects.length) % projects.length
                          ]
                        )
                      }
                      className="p-2 text-[#9DA9BA] hover:text-white hover:bg-[#141924] transition-colors cursor-pointer"
                      title="Previous Project"
                      aria-label="Previous project"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSelectProject(
                          projects[(currentIndex + 1) % projects.length]
                        )
                      }
                      className="p-2 text-[#9DA9BA] hover:text-white hover:bg-[#141924] border-l border-[#232B3A] transition-colors cursor-pointer"
                      title="Next Project"
                      aria-label="Next project"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {hasLiveUrl && (
                  <a
                    href={project.liveAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#141923] hover:bg-[#1D2433] border border-[#2A3346] text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Open in New Tab</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => setIsFullscreen((f) => !f)}
                  className="hidden sm:inline-flex p-2 bg-[#141923] hover:bg-[#1D2433] border border-[#2A3346] text-[#B8C4D4] hover:text-white transition-colors cursor-pointer"
                  title={isFullscreen ? 'Exit Fullscreen' : 'Expand Theater Mode'}
                  aria-label={isFullscreen ? 'Exit fullscreen' : 'Expand theater mode'}
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#A82026] hover:bg-[#BF262D] text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <X className="w-4 h-4" />
                  <span>Close</span>
                </button>
              </div>
            </div>

            {/* Interactive Viewport Canvas / Iframe Area */}
            <div className="relative flex-1 bg-[#050608] overflow-hidden">
              {hasLiveUrl ? (
                <>
                  {!iframeLoaded && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#06070A] text-center p-6 z-10">
                      <div className="w-8 h-8 border-2 border-[#2A3447] border-t-[#D4943A] rounded-full animate-spin" />
                      <p className="mt-4 text-sm text-[#B8C4D4]">
                        Loading interactive scene from external host...
                      </p>
                      <p className="mt-1 text-xs font-mono text-[#707E94] max-w-md truncate">
                        {project.liveAppUrl}
                      </p>
                    </div>
                  )}
                  <iframe
                    src={project.liveAppUrl}
                    title={project.title}
                    onLoad={() => setIframeLoaded(true)}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; xr-spatial-tracking; fullscreen"
                    allowFullScreen
                    className="w-full h-full border-0 bg-[#050608]"
                  />
                </>
              ) : (
                <Procedural3DStage
                  project={project}
                  onAttachUrl={() => onOpenAdminForProject(project)}
                />
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
