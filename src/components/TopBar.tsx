interface TopBarProps {
  onOpenAdmin: () => void;
  onLaunchFeatured: () => void;
}

export function TopBar({ onOpenAdmin, onLaunchFeatured }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#07090d]/85 backdrop-blur-md border-b border-[rgba(165,195,225,0.15)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="#top"
          className="font-display text-xl font-bold tracking-tight text-[#e6edf5] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5c8ab8]"
        >
          Aayan JF
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#8fa3b8]"
          aria-label="Primary navigation"
        >
          <a
            href="#featured-case"
            className="hover:text-[#e6edf5] transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
          >
            Featured
          </a>
          <a
            href="#case-archive"
            className="hover:text-[#e6edf5] transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
          >
            Case Files
          </a>
          <a
            href="#dossier"
            className="hover:text-[#e6edf5] transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
          >
            Dossier
          </a>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="hover:text-[#5c8ab8] transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline cursor-pointer"
          >
            Studio Admin
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onLaunchFeatured}
            className="px-4 py-1.5 bg-[#b8292f] hover:bg-[#cc3138] text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c8ab8]"
          >
            Launch Viewport
          </button>
        </div>
      </div>
    </header>
  );
}
