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

type ViewportRenderMode = 'shaded' | 'wireframe' | 'blizzard';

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

    const snow = Array.from({ length: 75 }, () => ({
      x: Math.random() * 1400,
      y: Math.random() * 800,
      r: 0.9 + Math.random() * 1.8,
      speed: 1.5 + Math.random() * 2.2,
    }));

    let raf = 0;
    const render = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      const bgGrad = ctx.createRadialGradient(
        w * 0.5,
        h * 0.45,
        30,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.72
      );
      if (renderMode === 'blizzard') {
        bgGrad.addColorStop(0, '#162030');
        bgGrad.addColorStop(1, '#07090d');
      } else if (renderMode === 'wireframe') {
        bgGrad.addColorStop(0, '#0e121a');
        bgGrad.addColorStop(1, '#07090d');
      } else {
        bgGrad.addColorStop(0, '#151b26');
        bgGrad.addColorStop(1, '#07090d');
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

      if (renderMode !== 'wireframe') {
        const core = ctx.createRadialGradient(
          w * 0.5,
          h * 0.52,
          4,
          w * 0.5,
          h * 0.52,
          140 * zoom
        );
        core.addColorStop(0, 'rgba(92, 138, 184, 0.28)');
        core.addColorStop(0.55, 'rgba(184, 41, 47, 0.14)');
        core.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = core;
        ctx.fillRect(0, 0, w, h);
      }

      for (let i = 0; i < edges.length; i += 1) {
        const [aIdx, bIdx] = edges[i];
        const a = projected[aIdx];
        const b = projected[bIdx];
        const isTerrain = aIdx >= gridStart || bIdx >= gridStart;

        if (isTerrain) {
          ctx.strokeStyle = 'rgba(143, 163, 184, 0.14)';
          ctx.lineWidth = 0.8;
        } else if (renderMode === 'wireframe') {
          ctx.strokeStyle = 'rgba(92, 138, 184, 0.78)';
          ctx.lineWidth = 1.1;
        } else if (renderMode === 'blizzard') {
          ctx.strokeStyle = 'rgba(205, 224, 245, 0.75)';
          ctx.lineWidth = 1.2;
        } else {
          ctx.strokeStyle = 'rgba(230, 237, 245, 0.72)';
          ctx.lineWidth = 1.25;
        }

        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      if (renderMode === 'blizzard') {
        ctx.fillStyle = 'rgba(230, 237, 245, 0.42)';
        for (const flake of snow) {
          ctx.beginPath();
          ctx.arc(flake.x % w, flake.y % h, flake.r, 0, Math.PI * 2);
          ctx.fill();
          flake.y += flake.speed;
          flake.x -= 0.9;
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
        <div className="pointer-events-auto flex items-center gap-1 p-1 bg-[#0e121a]/88 backdrop-blur-md border border-[rgba(165,195,225,0.15)]">
          {(['shaded', 'wireframe', 'blizzard'] as ViewportRenderMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setRenderMode(mode)}
              className={`px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                renderMode === mode
                  ? 'bg-[#b8292f] text-white'
                  : 'text-[#8fa3b8] hover:text-[#e6edf5]'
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
            className="px-3 py-1.5 bg-[#0e121a]/88 backdrop-blur-md hover:bg-[#151b26] border border-[rgba(165,195,225,0.15)] text-xs text-[#e6edf5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {autoRotate ? 'Pause Orbit' : 'Auto Orbit'}
          </button>
          <button
            type="button"
            onClick={() => {
              rotRef.current = { yaw: 0.55, pitch: 0.34, zoom: 1 };
            }}
            className="p-1.5 bg-[#0e121a]/88 backdrop-blur-md hover:bg-[#151b26] border border-[rgba(165,195,225,0.15)] text-[#e6edf5] transition-colors cursor-pointer"
            title="Reset Camera"
            aria-label="Reset 3D camera"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Guidance & Attach Live URL Prompt */}
      <div className="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0e121a]/88 backdrop-blur-md border border-[rgba(165,195,225,0.15)] px-4 py-3">
        <div className="text-xs text-[#8fa3b8]">
          <span className="text-[#5c8ab8] font-medium">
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
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#151b26] hover:bg-[#1e2636] border border-[rgba(165,195,225,0.15)] text-xs font-medium text-[#e6edf5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#5c8ab8]" />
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#07090d]/85 backdrop-blur-sm p-0 sm:p-4 lg:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="viewport-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className={`relative flex flex-col bg-[#0e121a] border border-[rgba(165,195,225,0.15)] shadow-2xl overflow-hidden ${
              isFullscreen
                ? 'w-full h-full'
                : 'w-full h-full sm:h-[88vh] sm:max-w-7xl'
            }`}
          >
            {/* Tactical Corner Brackets */}
            <span className="pointer-events-none absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-[#b8292f] z-20" />
            <span className="pointer-events-none absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-[#5c8ab8] z-20" />
            <span className="pointer-events-none absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-[#5c8ab8] z-20" />
            <span className="pointer-events-none absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-[#b8292f] z-20" />

            {/* Modal HUD Header */}
            <div className="px-4 sm:px-6 py-3 bg-[#0e121a]/95 backdrop-blur-md border-b border-[rgba(165,195,225,0.15)] flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-[#8fa3b8]">
                  <span className="font-mono text-[#5c8ab8] tabular-nums">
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
                  className="mt-0.5 font-display text-lg sm:text-xl font-bold text-[#e6edf5] truncate"
                >
                  {project.title}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {projects.length > 1 && (
                  <div className="flex items-center border border-[rgba(165,195,225,0.15)] bg-[#151b26]">
                    <button
                      type="button"
                      onClick={() =>
                        onSelectProject(
                          projects[
                            (currentIndex - 1 + projects.length) % projects.length
                          ]
                        )
                      }
                      className="p-2 text-[#8fa3b8] hover:text-[#e6edf5] hover:bg-[#1c2433] transition-colors cursor-pointer"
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
                      className="p-2 text-[#8fa3b8] hover:text-[#e6edf5] hover:bg-[#1c2433] border-l border-[rgba(165,195,225,0.15)] transition-colors cursor-pointer"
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
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#151b26] hover:bg-[#1e2636] border border-[rgba(165,195,225,0.15)] text-xs font-medium text-[#e6edf5] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Open in New Tab</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => setIsFullscreen((f) => !f)}
                  className="hidden sm:inline-flex p-2 bg-[#151b26] hover:bg-[#1e2636] border border-[rgba(165,195,225,0.15)] text-[#8fa3b8] hover:text-[#e6edf5] transition-colors cursor-pointer"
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
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#b8292f] hover:bg-[#cc3138] text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <X className="w-4 h-4" />
                  <span>Close</span>
                </button>
              </div>
            </div>

            {/* Interactive Viewport Canvas / Iframe Area */}
            <div className="relative flex-1 bg-[#07090d] overflow-hidden">
              {hasLiveUrl ? (
                <>
                  {!iframeLoaded && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#07090d] text-center p-6 z-10">
                      <div className="w-8 h-8 border-2 border-[rgba(165,195,225,0.15)] border-t-[#5c8ab8] rounded-full animate-spin" />
                      <p className="mt-4 text-sm text-[#e6edf5]">
                        Loading interactive scene from external host...
                      </p>
                      <p className="mt-1 text-xs font-mono text-[#8fa3b8] max-w-md truncate">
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
                    className="w-full h-full border-0 bg-[#07090d]"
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
