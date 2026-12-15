import { useState, type MouseEvent } from 'react';
import { ArrowUpRight, Play } from 'lucide-react';
import { HERO_ATELIER_IMAGE } from '../config/portfolioConfig';
import type { PortfolioProject } from '../types/portfolio';

interface TacticalHeroProps {
  featuredProject: PortfolioProject;
  totalProjects: number;
  onLaunchProject: (project: PortfolioProject) => void;
}

export function TacticalHero({
  featuredProject,
  totalProjects,
  onLaunchProject,
}: TacticalHeroProps) {
  const [coords, setCoords] = useState({ x: 47.61, y: 122.33 });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 90;
    const ny = ((e.clientY - rect.top) / rect.height) * 180;
    setCoords({
      x: Number((35 + nx * 0.25).toFixed(2)),
      y: Number((110 + ny * 0.15).toFixed(2)),
    });
  };

  return (
    <section
      id="top"
      className="relative pt-10 pb-12 sm:pt-14 sm:pb-16 border-b border-[#1A202B] dossier-paper-texture"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Column: Typographic Hierarchy & Primary Action */}
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div>
              <div className="flex items-center gap-3 text-xs font-mono text-[#8A98AC] tabular-nums">
                <span className="text-[#D4943A]">Case File #01</span>
                <span aria-hidden="true">·</span>
                <span>3D Designer, Modeler &amp; Interactive Web Developer</span>
              </div>

              <h1
                className="mt-4 font-display text-4xl sm:text-5xl xl:text-[3.5rem] font-bold tracking-tight text-white leading-[1.05]"
                style={{ textWrap: 'balance' }}
              >
                Noir Spatial Worlds &amp; Interactive 3D Web Architecture
              </h1>

              <p className="mt-5 text-base text-[#A8B2C1] leading-relaxed max-w-xl">
                Crafting atmospheric real-time 3D web experiences, rain-soaked
                game environments, and precision hard-surface models. Inspect
                each dossier below or launch live interactive scenes directly
                inside the tactical viewport.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onLaunchProject(featuredProject)}
                  className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#A82026] hover:bg-[#BF262D] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4943A]"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Launch Featured: {featuredProject.title.split('—')[0].trim()}</span>
                </button>

                <a
                  href="#case-archive"
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#0E1118] hover:bg-[#151A24] border border-[#262E3D] text-[#D2DAE6] text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6E8CA8]"
                >
                  <span>Browse Case Files</span>
                  <ArrowUpRight className="w-4 h-4 text-[#8A98AC]" />
                </a>
              </div>
            </div>

            {/* Active Featured Case Preview Line */}
            <div className="mt-10 pt-5 border-t border-[#1A202B] flex flex-wrap items-center justify-between gap-4 text-xs text-[#8A98AC]">
              <div className="flex items-center gap-2.5">
                <span className="text-[#D4943A] font-medium">Featured Prototype</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#E6E8EC]">{featuredProject.title}</span>
              </div>
              <span className="font-mono tabular-nums text-[#6E8CA8]">
                {featuredProject.coordinates || '47.6062° N · 122.3321° W'}
              </span>
            </div>
          </div>

          {/* Right Column: Tactical Atelier Visual Frame */}
          <div className="lg:col-span-6 flex">
            <div
              onMouseMove={handleMouseMove}
              className="relative w-full min-h-[300px] lg:h-full bg-[#0B0D12] border border-[#232A38] overflow-hidden group"
            >
              <img
                src={HERO_ATELIER_IMAGE}
                alt="Aayan JF neo-noir 3D design studio workstation overlooking a rainy city skyline"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
              />

              {/* Scrim for guaranteed HUD legibility */}
              <div
                className="absolute inset-0 bg-gradient-to-t from-[#060709]/85 via-[#060709]/20 to-[#060709]/35 pointer-events-none"
                aria-hidden="true"
              />

              {/* Subtle Tactical Reticle Brackets & Center Crosshair */}
              <span className="absolute top-3 left-3 w-4 h-4 border-t border-l border-[#D4943A]/80 pointer-events-none" />
              <span className="absolute top-3 right-3 w-4 h-4 border-t border-r border-[#6E8CA8]/80 pointer-events-none" />
              <span className="absolute bottom-3 left-3 w-4 h-4 border-b border-l border-[#6E8CA8]/80 pointer-events-none" />
              <span className="absolute bottom-3 right-3 w-4 h-4 border-b border-r border-[#D4943A]/80 pointer-events-none" />

              {/* Center Subtle Reticle Mark */}
              <div
                className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-45 group-hover:opacity-80 transition-opacity duration-200"
                aria-hidden="true"
              >
                <div className="relative w-12 h-12">
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-2.5 bg-[#D4943A]/70" />
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-px h-2.5 bg-[#D4943A]/70" />
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 h-px w-2.5 bg-[#D4943A]/70" />
                  <span className="absolute right-0 top-1/2 -translate-y-1/2 h-px w-2.5 bg-[#D4943A]/70" />
                </div>
              </div>

              {/* Bottom HUD Telemetry Strip inside Image */}
              <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4 text-xs">
                <div>
                  <p className="font-mono text-[#D4943A] tabular-nums">
                    {coords.x.toFixed(2)}° N / {coords.y.toFixed(2)}° W
                  </p>
                  <p className="mt-0.5 text-[#D8E0EB] font-medium">
                    Atelier Viewport — Geodesic Study
                  </p>
                </div>
                <span className="font-mono text-[#94A8C2] tabular-nums">
                  {String(totalProjects).padStart(2, '0')} Case Files
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Dossier Strip Below Split */}
        <div className="mt-10 pt-8 border-t border-[#1A202B] grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          <div>
            <p className="text-xs font-mono text-[#7D8B9F]">Primary Engines</p>
            <p className="mt-1.5 text-sm sm:text-base font-medium text-white">
              Three.js · Unreal 5 · Unity
            </p>
          </div>
          <div>
            <p className="text-xs font-mono text-[#7D8B9F]">Asset Pipeline</p>
            <p className="mt-1.5 text-sm sm:text-base font-medium text-white">
              Blender · Substance · GLSL
            </p>
          </div>
          <div>
            <p className="text-xs font-mono text-[#7D8B9F]">Interactive Delivery</p>
            <p className="mt-1.5 text-sm sm:text-base font-medium text-white">
              Live Embedded WebGL Viewports
            </p>
          </div>
          <div>
            <p className="text-xs font-mono text-[#7D8B9F]">Archived Builds</p>
            <p className="mt-1.5 text-sm sm:text-base font-medium text-white font-mono tabular-nums">
              {String(totalProjects).padStart(2, '0')} Active Case Files
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
