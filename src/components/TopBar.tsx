interface TopBarProps {
  onOpenAdmin: () => void;
  onLaunchFeatured: () => void;
}

export function TopBar({ onOpenAdmin, onLaunchFeatured }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#060709]/92 backdrop-blur-md border-b border-[#1A202B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark (single text element) */}
        <a
          href="#top"
          className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D4943A]"
        >
          Aayan JF
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#9DA9BA]"
          aria-label="Primary navigation"
        >
          <a
            href="#featured-case"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
          >
            Featured
          </a>
          <a
            href="#case-archive"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
          >
            Case Files
          </a>
          <a
            href="#dossier"
            className="hover:text-white transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
          >
            Dossier
          </a>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="hover:text-[#D4943A] transition-colors whitespace-nowrap shrink-0 underline-offset-4 hover:underline cursor-pointer"
          >
            Studio Admin
          </button>
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onLaunchFeatured}
            className="px-4 py-2 bg-[#A82026] hover:bg-[#BF262D] text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4943A]"
          >
            Launch Viewport
          </button>
        </div>
      </div>
    </header>
  );
}
