import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { SlidersHorizontal } from 'lucide-react';
import {
  DEFAULT_PROJECTS,
  GOOGLE_SHEET_CSV_URL,
} from './config/portfolioConfig';
import type {
  CmsSyncStatus,
  PortfolioProject,
  ProjectCategory,
  StudioAdminSettings,
} from './types/portfolio';
import { parseGoogleSheetCsv } from './utils/csvParser';
import { noirAudio } from './utils/noirAudioEngine';
import { SnowOverlay } from './components/SnowOverlay';
import { CaseFileIntro } from './components/CaseFileIntro';
import { TopBar } from './components/TopBar';
import { TacticalHero } from './components/TacticalHero';
import { ProjectCard } from './components/ProjectCard';
import { InteractiveViewportModal } from './components/InteractiveViewportModal';
import { AudioHudWidget } from './components/AudioHudWidget';
import { StudioAdminDrawer } from './components/StudioAdminDrawer';
import { DossierSection } from './components/DossierSection';

const STORAGE_PROJECTS_KEY = 'aayan_jf_portfolio_projects_v1';
const STORAGE_SETTINGS_KEY = 'aayan_jf_studio_settings_v1';

const CATEGORIES: ProjectCategory[] = [
  'All',
  '3D Web Experience',
  'Game Environment',
  '3D Model',
];

function loadSavedProjects(): PortfolioProject[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_PROJECTS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Ignore corrupted storage
  }
  return null;
}

function loadSavedSettings(): StudioAdminSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StudioAdminSettings>;
      return {
        sheetCsvUrl:
          typeof parsed.sheetCsvUrl === 'string' && parsed.sheetCsvUrl
            ? parsed.sheetCsvUrl
            : GOOGLE_SHEET_CSV_URL,
        passcodeEnabled: Boolean(parsed.passcodeEnabled),
        passcode: typeof parsed.passcode === 'string' ? parsed.passcode : '',
      };
    }
  } catch {
    // Ignore corrupted storage
  }
  return {
    sheetCsvUrl: GOOGLE_SHEET_CSV_URL,
    passcodeEnabled: false,
    passcode: '',
  };
}

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [projects, setProjects] = useState<PortfolioProject[]>(
    () => loadSavedProjects() ?? DEFAULT_PROJECTS
  );
  const [settings, setSettings] = useState<StudioAdminSettings>(loadSavedSettings);
  const [activeCategory, setActiveCategory] = useState<ProjectCategory>('All');
  const [viewportProject, setViewportProject] =
    useState<PortfolioProject | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [editingProject, setEditingProject] =
    useState<PortfolioProject | null>(null);
  const [syncStatus, setSyncStatus] = useState<CmsSyncStatus>('fallback');
  const [syncMessage, setSyncMessage] = useState<string>(
    'Using preloaded showcase dossier (connect Google Sheets or paste a CSV URL to sync live).'
  );

  // Persist local project list
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(projects));
    } catch {
      // Ignore storage quota errors
    }
  }, [projects]);

  // Persist Studio Admin settings
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  const syncFromGoogleSheet = useCallback(async (csvUrl: string) => {
    const trimmed = csvUrl.trim();
    if (!trimmed) {
      setSyncStatus('fallback');
      setSyncMessage(
        'No Google Sheet CSV URL configured. Displaying preloaded & local projects.'
      );
      return;
    }

    setSyncStatus('loading');
    setSyncMessage('Fetching published Google Sheet CSV...');
    try {
      const response = await fetch(trimmed);
      if (!response.ok) {
        throw new Error(`Sheet fetch returned status ${response.status}`);
      }
      const csvText = await response.text();
      const parsedSheet = parseGoogleSheetCsv(csvText);
      if (parsedSheet.length === 0) {
        throw new Error('Sheet CSV parsed with 0 project rows.');
      }

      setProjects((prev) => {
        const localAdded = prev.filter((p) => p.source === 'local');
        return [...parsedSheet, ...localAdded];
      });
      setSyncStatus('synced');
      setSyncMessage(
        `Synced ${parsedSheet.length} projects from Google Sheets CSV.`
      );
    } catch (err) {
      setSyncStatus('error');
      setSyncMessage(
        err instanceof Error
          ? `Google Sheet sync unavailable (${err.message}). Keeping current projects.`
          : 'Google Sheet sync unavailable. Keeping current projects.'
      );
    }
  }, []);

  // Auto-sync on mount if GOOGLE_SHEET_CSV_URL or saved sheetCsvUrl is provided
  useEffect(() => {
    if (settings.sheetCsvUrl) {
      void syncFromGoogleSheet(settings.sheetCsvUrl);
    }
  }, [settings.sheetCsvUrl, syncFromGoogleSheet]);

  // Global keyboard shortcut Shift+A to toggle Studio Admin
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.shiftKey && (e.key === 'A' || e.key === 'a')) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        e.preventDefault();
        setAdminOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleEnterCaseFile = useCallback(() => {
    setShowIntro(false);
    noirAudio.unlockIfNeeded();
  }, []);

  // Automatically fade out & mute background theme when a project experience/iframe opens,
  // and fade back in on close unless the user had manually muted.
  const isExperienceOpen = Boolean(viewportProject);
  useEffect(() => {
    noirAudio.setExperienceOpen(isExperienceOpen);
  }, [isExperienceOpen]);

  const featuredProject = useMemo(
    () => projects.find((p) => p.featured) ?? projects[0] ?? DEFAULT_PROJECTS[0],
    [projects]
  );

  const filteredProjects = useMemo(() => {
    const list =
      activeCategory === 'All'
        ? projects
        : projects.filter(
            (p) => p.category.toLowerCase() === activeCategory.toLowerCase()
          );
    return list;
  }, [projects, activeCategory]);

  const handleSaveProject = (saved: PortfolioProject) => {
    setProjects((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      const next = exists
        ? prev.map((p) => (p.id === saved.id ? saved : p))
        : [saved, ...prev];
      if (saved.featured) {
        return next.map((p) =>
          p.id === saved.id ? p : { ...p, featured: false }
        );
      }
      return next;
    });
    setEditingProject(null);
  };

  const handleDeleteProject = (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (viewportProject?.id === id) {
      setViewportProject(null);
    }
  };

  const handleToggleFeatured = (id: string) => {
    setProjects((prev) =>
      prev.map((p) => ({
        ...p,
        featured: p.id === id ? !p.featured : false,
      }))
    );
  };

  const handleApplyWorkspaceProjects = (
    sheetProjects: PortfolioProject[],
    sheetLabel: string
  ) => {
    setProjects((prev) => {
      const localAdded = prev.filter((p) => p.source === 'local');
      return [...sheetProjects, ...localAdded];
    });
    setSyncStatus('synced');
    setSyncMessage(
      `Synced ${sheetProjects.length} projects from Google Sheet "${sheetLabel}".`
    );
  };

  const handleResetDefaults = () => {
    localStorage.removeItem(STORAGE_PROJECTS_KEY);
    setProjects(DEFAULT_PROJECTS);
  };

  return (
    <div className="min-h-screen bg-[#07090d] text-[#e6edf5] relative">
      {/* Full-Screen Falling Winter Snow Particle Canvas */}
      <SnowOverlay />

      {/* Atmospheric Film Grain & Scanlines */}
      <div className="noir-grain fixed inset-0 z-10" aria-hidden="true" />
      <div className="hud-scanlines fixed inset-0 z-10" aria-hidden="true" />

      {/* Case File #01 Intro Curtain */}
      <CaseFileIntro visible={showIntro} onEnter={handleEnterCaseFile} />

      {/* 3-Zone Top Bar */}
      <motion.div
        initial={false}
        animate={{
          opacity: showIntro ? 0 : 1,
          y: showIntro ? -12 : 0,
        }}
        transition={{
          duration: 0.55,
          delay: showIntro ? 0 : 0.18,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="sticky top-0 z-30"
      >
        <TopBar
          onOpenAdmin={() => {
            setEditingProject(null);
            setAdminOpen(true);
          }}
          onLaunchFeatured={() => setViewportProject(featuredProject)}
        />
      </motion.div>

      <main className="relative z-20">
        {/* Typographic Noir Hero */}
        <motion.div
          initial={false}
          animate={{
            opacity: showIntro ? 0 : 1,
            y: showIntro ? 28 : 0,
          }}
          transition={{
            duration: 0.68,
            delay: showIntro ? 0 : 0.26,
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          <TacticalHero
            featuredProject={featuredProject}
            totalProjects={projects.length}
            onLaunchProject={(proj) => setViewportProject(proj)}
          />
        </motion.div>

        {/* Featured Prototype Showcase */}
        <motion.section
          id="featured-case"
          initial={false}
          animate={{
            opacity: showIntro ? 0 : 1,
            y: showIntro ? 24 : 0,
          }}
          transition={{
            duration: 0.68,
            delay: showIntro ? 0 : 0.36,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="py-10 sm:py-12 border-b border-[rgba(165,195,225,0.15)] bg-[#0e121a]/60"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
              <div>
                <p className="text-xs font-mono text-[#b8292f]">
                  Featured Prototype
                </p>
                <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#e6edf5]">
                  Primary Interactive Exhibit
                </h2>
              </div>
              <p className="text-xs text-[#8fa3b8]">
                Click Launch Experience to open the live embedded 3D viewport
              </p>
            </div>

            <ProjectCard
              project={featuredProject}
              index={0}
              featuredLayout
              onLaunch={(proj) => setViewportProject(proj)}
            />
          </div>
        </motion.section>

        {/* Investigation Board / Case File Archive */}
        <motion.section
          id="case-archive"
          initial={false}
          animate={{
            opacity: showIntro ? 0 : 1,
            y: showIntro ? 24 : 0,
          }}
          transition={{
            duration: 0.7,
            delay: showIntro ? 0 : 0.46,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="py-11 sm:py-14"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
              <div>
                <p className="text-xs font-mono text-[#5c8ab8]">
                  Investigation Board
                </p>
                <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#e6edf5]">
                  Selected Case Files
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Interactive Segmented Category Filter */}
                <div
                  className="flex flex-wrap items-center gap-1 p-1 bg-[#0e121a] border border-[rgba(165,195,225,0.15)]"
                  role="group"
                  aria-label="Filter projects by discipline"
                >
                  {CATEGORIES.map((category) => (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setActiveCategory(category)}
                      className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        activeCategory === category
                          ? 'bg-[#b8292f] text-white'
                          : 'text-[#8fa3b8] hover:text-[#e6edf5]'
                      }`}
                    >
                      {category}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingProject(null);
                    setAdminOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#151b26] hover:bg-[#1c2433] border border-[rgba(165,195,225,0.15)] text-xs font-medium text-[#e6edf5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#5c8ab8]" />
                  <span>Manage &amp; Sheets CMS</span>
                </button>
              </div>
            </div>

            {filteredProjects.length === 0 ? (
              <div className="p-10 bg-[#151b26] border border-[rgba(165,195,225,0.15)] text-center">
                <p className="text-base font-medium text-[#e6edf5]">
                  No case files match the &ldquo;{activeCategory}&rdquo; filter.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveCategory('All')}
                  className="mt-4 px-4 py-2 bg-[#b8292f] hover:bg-[#cc3138] text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  Show All Projects
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredProjects.map((project, idx) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    index={idx}
                    onLaunch={(proj) => setViewportProject(proj)}
                  />
                ))}
              </div>
            )}
          </div>
        </motion.section>

        {/* Operative Dossier & Footer */}
        <motion.div
          initial={false}
          animate={{
            opacity: showIntro ? 0 : 1,
            y: showIntro ? 20 : 0,
          }}
          transition={{
            duration: 0.7,
            delay: showIntro ? 0 : 0.54,
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          <DossierSection
            onOpenAdmin={() => {
              setEditingProject(null);
              setAdminOpen(true);
            }}
          />
        </motion.div>
      </main>

      {/* Morphing Interactive 3D Viewport Modal */}
      <InteractiveViewportModal
        project={viewportProject}
        projects={projects}
        onClose={() => {
          noirAudio.setExperienceOpen(false);
          setViewportProject(null);
        }}
        onSelectProject={(proj) => setViewportProject(proj)}
        onOpenAdminForProject={(proj) => {
          noirAudio.setExperienceOpen(false);
          setViewportProject(null);
          setEditingProject(proj);
          setAdminOpen(true);
        }}
      />

      {/* Toggleable Studio Admin Drawer */}
      <StudioAdminDrawer
        open={adminOpen}
        projects={projects}
        editingProject={editingProject}
        settings={settings}
        syncStatus={syncStatus}
        syncMessage={syncMessage}
        onClose={() => setAdminOpen(false)}
        onSaveProject={handleSaveProject}
        onDeleteProject={handleDeleteProject}
        onToggleFeatured={handleToggleFeatured}
        onUpdateSettings={setSettings}
        onSyncSheet={syncFromGoogleSheet}
        onImportProjects={(imported) => setProjects(imported)}
        onApplyWorkspaceProjects={handleApplyWorkspaceProjects}
        onResetDefaults={handleResetDefaults}
      />

      {/* Corner Atmospheric Audio HUD */}
      <AudioHudWidget />
    </div>
  );
}
