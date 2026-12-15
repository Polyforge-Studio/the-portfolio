import { useCallback, useEffect, useMemo, useState } from 'react';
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
    'Using preloaded showcase dossier (paste a Google Sheet CSV URL to sync live).'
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

  const handleEnterCaseFile = useCallback((withAudio: boolean) => {
    setShowIntro(false);
    void noirAudio.initializeAndPlay(!withAudio);
  }, []);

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

  const handleResetDefaults = () => {
    localStorage.removeItem(STORAGE_PROJECTS_KEY);
    setProjects(DEFAULT_PROJECTS);
  };

  return (
    <div className="min-h-screen bg-[#060709] text-[#E6E8EC] relative">
      {/* Atmospheric Film Grain & Scanlines */}
      <div className="noir-grain fixed inset-0 z-10" aria-hidden="true" />
      <div className="hud-scanlines fixed inset-0 z-10" aria-hidden="true" />

      {/* Case File #01 Intro Curtain */}
      <CaseFileIntro visible={showIntro} onEnter={handleEnterCaseFile} />

      {/* 3-Zone Top Bar */}
      <TopBar
        onOpenAdmin={() => {
          setEditingProject(null);
          setAdminOpen(true);
        }}
        onLaunchFeatured={() => setViewportProject(featuredProject)}
      />

      <main className="relative z-20">
        {/* Split-Screen Noir Hero */}
        <TacticalHero
          featuredProject={featuredProject}
          totalProjects={projects.length}
          onLaunchProject={(proj) => setViewportProject(proj)}
        />

        {/* Featured Prototype Showcase */}
        <section
          id="featured-case"
          className="py-14 sm:py-16 border-b border-[#1A202B]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-mono text-[#D4943A]">
                  Featured Prototype
                </p>
                <h2 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                  Primary Interactive Exhibit
                </h2>
              </div>
              <p className="text-xs text-[#8A98AC]">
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
        </section>

        {/* Investigation Board / Case File Archive */}
        <section id="case-archive" className="py-14 sm:py-18">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
              <div>
                <p className="text-xs font-mono text-[#6E8CA8]">
                  Investigation Board
                </p>
                <h2 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                  Selected Case Files
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Interactive Segmented Category Filter */}
                <div
                  className="flex flex-wrap items-center gap-1 p-1 bg-[#0C0F16] border border-[#1E2532]"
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
                          ? 'bg-[#A82026] text-white'
                          : 'text-[#9DA9BA] hover:text-white'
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
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0E121A] hover:bg-[#161C28] border border-[#262F40] text-xs font-medium text-[#D2DAE6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#D4943A]" />
                  <span>Manage Projects</span>
                </button>
              </div>
            </div>

            {filteredProjects.length === 0 ? (
              <div className="p-12 bg-[#0B0D12] border border-[#1E2532] text-center">
                <p className="text-base font-medium text-white">
                  No case files match the "{activeCategory}" filter.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveCategory('All')}
                  className="mt-4 px-4 py-2 bg-[#A82026] hover:bg-[#BF262D] text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  Show All Projects
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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
        </section>

        {/* Operative Dossier & Footer */}
        <DossierSection
          onOpenAdmin={() => {
            setEditingProject(null);
            setAdminOpen(true);
          }}
        />
      </main>

      {/* Morphing Interactive 3D Viewport Modal */}
      <InteractiveViewportModal
        project={viewportProject}
        projects={projects}
        onClose={() => setViewportProject(null)}
        onSelectProject={(proj) => setViewportProject(proj)}
        onOpenAdminForProject={(proj) => {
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
        onResetDefaults={handleResetDefaults}
      />

      {/* Corner Atmospheric Audio HUD */}
      <AudioHudWidget />
    </div>
  );
}
