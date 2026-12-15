import { useState } from 'react';
import { ExternalLink, Play, Box } from 'lucide-react';
import type { PortfolioProject } from '../types/portfolio';

interface ProjectCardProps {
  project: PortfolioProject;
  index: number;
  featuredLayout?: boolean;
  onLaunch: (project: PortfolioProject) => void;
}

export function ProjectCard({
  project,
  index,
  featuredLayout = false,
  onLaunch,
}: ProjectCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const caseNumber = String(index + 1).padStart(2, '0');
  const hasLiveUrl = Boolean(
    project.liveAppUrl &&
      (project.liveAppUrl.startsWith('http://') ||
        project.liveAppUrl.startsWith('https://') ||
        project.liveAppUrl.startsWith('/'))
  );

  return (
    <article
      className={`group relative bg-[#151b26] border border-[rgba(165,195,225,0.15)] hover:border-[#5c8ab8]/60 transition-colors duration-200 flex flex-col ${
        featuredLayout ? 'lg:grid lg:grid-cols-12' : ''
      }`}
    >
      {/* Tactical Reticle Corner Brackets */}
      <span
        className="pointer-events-none absolute -top-px -left-px w-3 h-3 border-t-2 border-l-2 border-[#b8292f] opacity-55 group-hover:opacity-100 transition-opacity duration-200 z-10"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute -top-px -right-px w-3 h-3 border-t-2 border-r-2 border-[#5c8ab8] opacity-55 group-hover:opacity-100 transition-opacity duration-200 z-10"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute -bottom-px -left-px w-3 h-3 border-b-2 border-l-2 border-[#5c8ab8] opacity-55 group-hover:opacity-100 transition-opacity duration-200 z-10"
        aria-hidden="true"
      />
      <span
        className="pointer-events-none absolute -bottom-px -right-px w-3 h-3 border-b-2 border-r-2 border-[#b8292f] opacity-55 group-hover:opacity-100 transition-opacity duration-200 z-10"
        aria-hidden="true"
      />

      {/* Thumbnail Stage */}
      <div
        onClick={() => onLaunch(project)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onLaunch(project);
          }
        }}
        aria-label={`Launch interactive viewport for ${project.title}`}
        className={`relative overflow-hidden bg-[#0e121a] cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#5c8ab8] ${
          featuredLayout
            ? 'lg:col-span-7 aspect-[16/10] lg:aspect-auto lg:min-h-[340px]'
            : 'aspect-[4/3]'
        }`}
      >
        {!imgFailed && project.thumbnailUrl ? (
          <img
            src={project.thumbnailUrl}
            alt={project.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-[#151b26] via-[#0e121a] to-[#07090d] text-center">
            <Box className="w-8 h-8 text-[#5c8ab8] mb-3" />
            <p className="font-display text-lg text-[#e6edf5]">{project.title}</p>
            <p className="mt-1 text-xs text-[#8fa3b8]">{project.category}</p>
          </div>
        )}

        {/* Measured Contrast Scrim */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#07090d]/85 via-[#07090d]/20 to-transparent pointer-events-none"
          aria-hidden="true"
        />

        {/* Subtle Hover Crosshair Reticle */}
        <div
          className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none"
          aria-hidden="true"
        >
          <div className="w-12 h-12 border border-[#5c8ab8]/80 rounded-full flex items-center justify-center bg-[#07090d]/60 backdrop-blur-xs">
            <Play className="w-4 h-4 text-white fill-white ml-0.5" />
          </div>
        </div>

        {/* Bottom HUD Index Line */}
        <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between text-xs font-mono text-[#e6edf5]/85 tabular-nums pointer-events-none">
          <span>Exhibit {caseNumber}</span>
          <span className="text-[#8fa3b8]">
            {project.coordinates || (hasLiveUrl ? 'Live WebGL Link' : 'Interactive Preview')}
          </span>
        </div>
      </div>

      {/* Card Dossier Content */}
      <div
        className={`p-5 flex flex-col justify-between ${
          featuredLayout ? 'lg:col-span-5 lg:p-6' : 'flex-1'
        }`}
      >
        <div>
          {/* Zero-Pill Metadata Line */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#8fa3b8]">
            <span className="text-[#5c8ab8] font-medium">{project.category}</span>
            <span aria-hidden="true">·</span>
            <span>{project.tools.join(' · ')}</span>
          </div>

          <h3
            className={`mt-2 font-display font-bold tracking-tight text-[#e6edf5] leading-snug ${
              featuredLayout ? 'text-2xl sm:text-3xl' : 'text-xl'
            }`}
          >
            {project.title}
          </h3>

          <p className="mt-2.5 text-sm text-[#8fa3b8] leading-relaxed">
            {project.description}
          </p>
        </div>

        <div className="mt-5 pt-3.5 border-t border-[rgba(165,195,225,0.12)] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onLaunch(project)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#b8292f] hover:bg-[#cc3138] text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c8ab8]"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Launch Experience</span>
          </button>

          {hasLiveUrl ? (
            <a
              href={project.liveAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs text-[#8fa3b8] hover:text-[#e6edf5] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c8ab8]"
            >
              <span>Open Tab</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            <span className="text-xs font-mono text-[#8fa3b8]/75 tabular-nums">
              {project.year || '2026'}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
