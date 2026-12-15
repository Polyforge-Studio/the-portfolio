import { ArrowUpRight, Play } from 'lucide-react';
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
  return (
    <section
      id="top"
      className="relative pt-10 pb-10 sm:pt-14 sm:pb-12 border-b border-[rgba(165,195,225,0.15)] blizzard-vignette"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative p-6 sm:p-10 bg-[#0b0f17]/90 backdrop-blur-sm border border-[rgba(165,195,225,0.22)] shadow-2xl">
          {/* Subtle Tactical Corner Brackets */}
          <span
            className="absolute -top-px -left-px w-4 h-4 border-t-2 border-l-2 border-[#b8292f] pointer-events-none"
            aria-hidden="true"
          />
          <span
            className="absolute -top-px -right-px w-4 h-4 border-t-2 border-r-2 border-[#5c8ab8] pointer-events-none"
            aria-hidden="true"
          />
          <span
            className="absolute -bottom-px -left-px w-4 h-4 border-b-2 border-l-2 border-[#5c8ab8] pointer-events-none"
            aria-hidden="true"
          />
          <span
            className="absolute -bottom-px -right-px w-4 h-4 border-b-2 border-r-2 border-[#b8292f] pointer-events-none"
            aria-hidden="true"
          />

          <div className="max-w-3xl">
            <div className="flex items-center gap-2.5 text-xs font-mono text-[#9fb4ca] tabular-nums">
              <span className="text-[#6ea1d4] font-semibold">Case File #01</span>
              <span aria-hidden="true">·</span>
              <span>3D Designer, Modeler &amp; Interactive Web Developer</span>
            </div>

            {/* Hero Title — replace with your own headline copy anytime */}
            <div className="mt-4 pl-5 border-l-4 border-[#b8292f]">
              <h1
                className="font-display text-4xl sm:text-5xl xl:text-[3.6rem] font-bold tracking-tight text-white leading-[1.02]"
                style={{ textWrap: 'balance' }}
              >
                Aayan JF — Interactive 3D &amp; Web Portfolio
              </h1>
            </div>

            <p className="mt-5 text-sm sm:text-base text-[#b9c7d8] leading-relaxed max-w-2xl">
              Real-time 3D web experiences, game environments, and hard-surface
              models. Inspect each case file below or launch live interactive
              scenes directly inside the viewport.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onLaunchProject(featuredProject)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#b8292f] hover:bg-[#cc3138] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c8ab8]"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>
                  Launch Featured: {featuredProject.title.split('—')[0].trim()}
                </span>
              </button>

              <a
                href="#case-archive"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#151b26] hover:bg-[#1c2433] border border-[rgba(165,195,225,0.15)] text-[#e6edf5] text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c8ab8]"
              >
                <span>Browse Case Files</span>
                <ArrowUpRight className="w-4 h-4 text-[#8fa3b8]" />
              </a>
            </div>
          </div>

          {/* Active Featured Case Preview Line */}
          <div className="mt-8 pt-4 border-t border-[rgba(165,195,225,0.15)] flex flex-wrap items-center justify-between gap-4 text-xs text-[#8fa3b8]">
            <div className="flex items-center gap-2">
              <span className="text-[#b8292f] font-medium">
                Featured Prototype
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[#e6edf5]">{featuredProject.title}</span>
            </div>
            <span className="font-mono tabular-nums text-[#5c8ab8]">
              {featuredProject.coordinates || '40.7128° N · 74.0060° W'}
            </span>
          </div>
        </div>

        {/* Full-Width 4-Column Dossier Strip Below */}
        <div className="mt-8 pt-6 border-t border-[rgba(165,195,225,0.15)] grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          <div>
            <p className="text-xs font-mono text-[#8fa3b8]">Primary Engines</p>
            <p className="mt-1 text-sm sm:text-base font-medium text-[#e6edf5]">
              Three.js · Unreal 5 · Unity
            </p>
          </div>
          <div>
            <p className="text-xs font-mono text-[#8fa3b8]">Asset Pipeline</p>
            <p className="mt-1 text-sm sm:text-base font-medium text-[#e6edf5]">
              Blender · Substance · GLSL
            </p>
          </div>
          <div>
            <p className="text-xs font-mono text-[#8fa3b8]">Interactive Delivery</p>
            <p className="mt-1 text-sm sm:text-base font-medium text-[#e6edf5]">
              Live Embedded WebGL Viewports
            </p>
          </div>
          <div>
            <p className="text-xs font-mono text-[#8fa3b8]">Archived Builds</p>
            <p className="mt-1 text-sm sm:text-base font-medium text-[#e6edf5] font-mono tabular-nums">
              {String(totalProjects).padStart(2, '0')} Active Case Files
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
