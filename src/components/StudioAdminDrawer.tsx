import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  X,
  Plus,
  Trash2,
  Download,
  Upload,
  RefreshCw,
  Lock,
  Unlock,
  Star,
  Pencil,
  RotateCcw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type {
  CmsSyncStatus,
  PortfolioProject,
  StudioAdminSettings,
} from '../types/portfolio';
import {
  exportProjectsToJson,
  parseImportedProjectsJson,
} from '../utils/csvParser';

interface StudioAdminDrawerProps {
  open: boolean;
  projects: PortfolioProject[];
  editingProject: PortfolioProject | null;
  settings: StudioAdminSettings;
  syncStatus: CmsSyncStatus;
  syncMessage: string;
  onClose: () => void;
  onSaveProject: (project: PortfolioProject) => void;
  onDeleteProject: (id: string) => void;
  onToggleFeatured: (id: string) => void;
  onUpdateSettings: (next: StudioAdminSettings) => void;
  onSyncSheet: (csvUrl: string) => Promise<void>;
  onImportProjects: (imported: PortfolioProject[]) => void;
  onResetDefaults: () => void;
}

type AdminTab = 'editor' | 'list' | 'sheets' | 'backup';

const EMPTY_FORM = {
  id: '',
  title: '',
  category: '3D Web Experience',
  description: '',
  toolsText: 'Blender, Three.js, React',
  thumbnailUrl: '',
  liveAppUrl: '',
  featured: false,
  coordinates: '',
};

export function StudioAdminDrawer({
  open,
  projects,
  editingProject,
  settings,
  syncStatus,
  syncMessage,
  onClose,
  onSaveProject,
  onDeleteProject,
  onToggleFeatured,
  onUpdateSettings,
  onSyncSheet,
  onImportProjects,
  onResetDefaults,
}: StudioAdminDrawerProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('editor');
  const [form, setForm] = useState(EMPTY_FORM);
  const [sheetInput, setSheetInput] = useState(settings.sheetCsvUrl);
  const [feedback, setFeedback] = useState<string>('');
  const [unlockedSession, setUnlockedSession] = useState(
    !settings.passcodeEnabled
  );
  const [pinAttempt, setPinAttempt] = useState('');
  const [newPasscode, setNewPasscode] = useState(settings.passcode || '');

  useEffect(() => {
    setSheetInput(settings.sheetCsvUrl);
  }, [settings.sheetCsvUrl]);

  useEffect(() => {
    if (!settings.passcodeEnabled) {
      setUnlockedSession(true);
    }
  }, [settings.passcodeEnabled]);

  useEffect(() => {
    if (editingProject) {
      setForm({
        id: editingProject.id,
        title: editingProject.title,
        category: editingProject.category,
        description: editingProject.description,
        toolsText: editingProject.tools.join(', '),
        thumbnailUrl: editingProject.thumbnailUrl,
        liveAppUrl: editingProject.liveAppUrl,
        featured: editingProject.featured,
        coordinates: editingProject.coordinates || '',
      });
      setActiveTab('editor');
    }
  }, [editingProject]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleSubmitProject = (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setFeedback('Please enter a project title.');
      return;
    }

    const tools = form.toolsText
      .split(/[,|/;·]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    const id =
      form.id ||
      `${form.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-4)}`;

    onSaveProject({
      id,
      title: form.title.trim(),
      category: form.category.trim() || '3D Web Experience',
      description: form.description.trim(),
      tools: tools.length > 0 ? tools : ['Three.js', 'Blender'],
      thumbnailUrl: form.thumbnailUrl.trim(),
      liveAppUrl: form.liveAppUrl.trim(),
      featured: form.featured,
      source: 'local',
      coordinates: form.coordinates.trim() || undefined,
      year: '2026',
    });

    setForm(EMPTY_FORM);
    setFeedback(
      form.id ? 'Project updated in local storage.' : 'Project added to portfolio.'
    );
  };

  const handleExportJson = () => {
    const json = exportProjectsToJson(projects);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'aayan-jf-projects.json';
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('Exported projects to aayan-jf-projects.json.');
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseImportedProjectsJson(text);
      if (parsed.length === 0) {
        setFeedback('No valid project entries found in JSON file.');
        return;
      }
      onImportProjects(parsed);
      setFeedback(`Imported ${parsed.length} projects from JSON.`);
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Failed to parse JSON file.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleUnlock = (e: FormEvent) => {
    e.preventDefault();
    if (pinAttempt === settings.passcode) {
      setUnlockedSession(true);
      setPinAttempt('');
      setFeedback('');
    } else {
      setFeedback('Incorrect passcode.');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Studio Admin Drawer"
        >
          <div className="flex-1" onClick={onClose} aria-hidden="true" />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-lg bg-[#090B10] border-l border-[#232B3A] h-full flex flex-col shadow-2xl"
          >
            {/* Header */}
            <div className="px-6 py-4 bg-[#0D1017] border-b border-[#1E2532] flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-[#D4943A]">Studio Admin</p>
                <h2 className="font-display text-xl font-bold text-white">
                  Project &amp; CMS Manager
                </h2>
              </div>

              <div className="flex items-center gap-2">
                {settings.passcodeEnabled && unlockedSession && (
                  <button
                    type="button"
                    onClick={() => setUnlockedSession(false)}
                    className="p-2 bg-[#141923] hover:bg-[#1C2331] border border-[#283142] text-[#9DA9BA] hover:text-white transition-colors cursor-pointer"
                    title="Lock Studio Admin"
                    aria-label="Lock Studio Admin"
                  >
                    <Lock className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 bg-[#141923] hover:bg-[#1C2331] border border-[#283142] text-[#C8D0DC] hover:text-white transition-colors cursor-pointer"
                  aria-label="Close Studio Admin"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {!unlockedSession ? (
              <div className="p-6 flex-1 flex flex-col justify-center">
                <div className="p-6 bg-[#0E1118] border border-[#242D3D]">
                  <div className="flex items-center gap-2 text-[#D4943A] text-sm font-medium">
                    <Lock className="w-4 h-4" />
                    <span>Studio Admin Locked</span>
                  </div>
                  <p className="mt-2 text-xs text-[#9DA9BA] leading-relaxed">
                    Enter your local passcode to edit projects, update live
                    URLs, or modify Google Sheets CMS settings.
                  </p>
                  <form onSubmit={handleUnlock} className="mt-4 space-y-3">
                    <input
                      type="password"
                      value={pinAttempt}
                      onChange={(e) => setPinAttempt(e.target.value)}
                      placeholder="Enter passcode"
                      className="w-full px-3.5 py-2.5 bg-[#07090D] border border-[#283142] text-sm text-white focus:outline-none focus:border-[#D4943A]"
                    />
                    {feedback && (
                      <p className="text-xs text-[#E2555B]">{feedback}</p>
                    )}
                    <button
                      type="submit"
                      className="w-full py-2.5 bg-[#A82026] hover:bg-[#BF262D] text-white text-sm font-medium transition-colors cursor-pointer"
                    >
                      Unlock Drawer
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <>
                {/* Navigation Tabs */}
                <div className="px-6 py-2.5 bg-[#0B0E14] border-b border-[#1A202B] flex items-center gap-1 overflow-x-auto">
                  {(
                    [
                      ['editor', 'Add / Edit'],
                      ['list', `Projects (${projects.length})`],
                      ['sheets', 'Google Sheets'],
                      ['backup', 'JSON & Lock'],
                    ] as [AdminTab, string][]
                  ).map(([tabKey, label]) => (
                    <button
                      key={tabKey}
                      type="button"
                      onClick={() => {
                        setActiveTab(tabKey);
                        setFeedback('');
                      }}
                      className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        activeTab === tabKey
                          ? 'bg-[#A82026] text-white'
                          : 'text-[#8A98AC] hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Drawer Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-5">
                  {feedback && (
                    <div className="px-3.5 py-2.5 bg-[#121824] border border-[#2B374D] text-xs text-[#D8E2F0] flex items-center justify-between gap-2">
                      <span>{feedback}</span>
                      <button
                        type="button"
                        onClick={() => setFeedback('')}
                        className="text-[#8A98AC] hover:text-white cursor-pointer"
                        aria-label="Dismiss notice"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {activeTab === 'editor' && (
                    <form onSubmit={handleSubmitProject} className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-white">
                          {form.id ? 'Edit Project Entry' : 'Add New Project'}
                        </h3>
                        {form.id && (
                          <button
                            type="button"
                            onClick={() => setForm(EMPTY_FORM)}
                            className="text-xs text-[#D4943A] hover:underline cursor-pointer"
                          >
                            Clear / New Entry
                          </button>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs text-[#9DA9BA] mb-1.5">
                          Project Title
                        </label>
                        <input
                          type="text"
                          required
                          value={form.title}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, title: e.target.value }))
                          }
                          placeholder="The Dome — Panoramic Hilltop Dining"
                          className="w-full px-3.5 py-2 bg-[#060709] border border-[#242C3B] text-sm text-white focus:outline-none focus:border-[#D4943A]"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-[#9DA9BA] mb-1.5">
                            Category
                          </label>
                          <select
                            value={form.category}
                            onChange={(e) =>
                              setForm((f) => ({ ...f, category: e.target.value }))
                            }
                            className="w-full px-3 py-2 bg-[#060709] border border-[#242C3B] text-sm text-white focus:outline-none focus:border-[#D4943A]"
                          >
                            <option value="3D Web Experience">
                              3D Web Experience
                            </option>
                            <option value="Game Environment">
                              Game Environment
                            </option>
                            <option value="3D Model">3D Model</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs text-[#9DA9BA] mb-1.5">
                            Tools / Stack (comma-separated)
                          </label>
                          <input
                            type="text"
                            value={form.toolsText}
                            onChange={(e) =>
                              setForm((f) => ({ ...f, toolsText: e.target.value }))
                            }
                            placeholder="Blender, Three.js, React"
                            className="w-full px-3.5 py-2 bg-[#060709] border border-[#242C3B] text-sm text-white focus:outline-none focus:border-[#D4943A]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs text-[#9DA9BA] mb-1.5">
                          Live Interactive App URL (for iframe Viewport)
                        </label>
                        <input
                          type="url"
                          value={form.liveAppUrl}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, liveAppUrl: e.target.value }))
                          }
                          placeholder="https://your-published-3d-app.web.app"
                          className="w-full px-3.5 py-2 bg-[#060709] border border-[#242C3B] text-sm text-white focus:outline-none focus:border-[#D4943A]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-[#9DA9BA] mb-1.5">
                          Thumbnail Image URL
                        </label>
                        <input
                          type="text"
                          value={form.thumbnailUrl}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              thumbnailUrl: e.target.value,
                            }))
                          }
                          placeholder="https://... or /src/assets/images/..."
                          className="w-full px-3.5 py-2 bg-[#060709] border border-[#242C3B] text-sm text-white focus:outline-none focus:border-[#D4943A]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-[#9DA9BA] mb-1.5">
                          Description
                        </label>
                        <textarea
                          rows={3}
                          value={form.description}
                          onChange={(e) =>
                            setForm((f) => ({
                              ...f,
                              description: e.target.value,
                            }))
                          }
                          placeholder="Describe the 3D pipeline, spatial interaction, and lighting direction..."
                          className="w-full px-3.5 py-2 bg-[#060709] border border-[#242C3B] text-sm text-white focus:outline-none focus:border-[#D4943A]"
                        />
                      </div>

                      <label className="flex items-center gap-2.5 text-xs text-[#C8D0DC] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={form.featured}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, featured: e.target.checked }))
                          }
                          className="accent-[#A82026] w-4 h-4"
                        />
                        <span>Mark as Featured Case File</span>
                      </label>

                      <button
                        type="submit"
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#A82026] hover:bg-[#BF262D] text-white text-sm font-medium transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{form.id ? 'Save Changes' : 'Add Project'}</span>
                      </button>
                    </form>
                  )}

                  {activeTab === 'list' && (
                    <div className="space-y-3">
                      {projects.map((proj) => (
                        <div
                          key={proj.id}
                          className="p-3.5 bg-[#0D1017] border border-[#1E2532] flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-white truncate">
                              {proj.title}
                            </p>
                            <p className="mt-0.5 text-xs text-[#8A98AC] truncate">
                              {proj.category} · {proj.tools.join(' · ')}
                            </p>
                            <p className="mt-1 text-[11px] font-mono text-[#6E8CA8] truncate">
                              {proj.liveAppUrl || 'Built-in 3D preview active'}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onToggleFeatured(proj.id)}
                              className={`p-1.5 border transition-colors cursor-pointer ${
                                proj.featured
                                  ? 'bg-[#261D10] border-[#D4943A] text-[#D4943A]'
                                  : 'bg-[#080A0E] border-[#232A38] text-[#7D8B9F] hover:text-white'
                              }`}
                              title="Toggle Featured"
                              aria-label={`Toggle featured for ${proj.title}`}
                            >
                              <Star className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setForm({
                                  id: proj.id,
                                  title: proj.title,
                                  category: proj.category,
                                  description: proj.description,
                                  toolsText: proj.tools.join(', '),
                                  thumbnailUrl: proj.thumbnailUrl,
                                  liveAppUrl: proj.liveAppUrl,
                                  featured: proj.featured,
                                  coordinates: proj.coordinates || '',
                                });
                                setActiveTab('editor');
                              }}
                              className="p-1.5 bg-[#080A0E] border border-[#232A38] text-[#9DA9BA] hover:text-white transition-colors cursor-pointer"
                              title="Edit Project"
                              aria-label={`Edit ${proj.title}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteProject(proj.id)}
                              className="p-1.5 bg-[#080A0E] border border-[#232A38] text-[#9DA9BA] hover:text-[#E2555B] transition-colors cursor-pointer"
                              title="Delete Project"
                              aria-label={`Delete ${proj.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {activeTab === 'sheets' && (
                    <div className="space-y-4">
                      <div>
                        <h3 className="text-sm font-semibold text-white">
                          Google Sheets CSV Integration
                        </h3>
                        <p className="mt-1.5 text-xs text-[#9DA9BA] leading-relaxed">
                          Publish your Google Sheet as CSV (File → Share →
                          Publish to web → CSV) and paste the URL below or into{' '}
                          <code className="font-mono text-[#D4943A]">
                            GOOGLE_SHEET_CSV_URL
                          </code>{' '}
                          in <code className="font-mono">portfolioConfig.ts</code>.
                        </p>
                      </div>

                      <div className="p-3 bg-[#060709] border border-[#1E2532] text-xs font-mono text-[#8CA2BE] overflow-x-auto">
                        Title, Category, Description, Tools, Thumbnail_URL,
                        Live_App_URL, Featured
                      </div>

                      <div>
                        <label className="block text-xs text-[#9DA9BA] mb-1.5">
                          Published Google Sheet CSV URL
                        </label>
                        <input
                          type="url"
                          value={sheetInput}
                          onChange={(e) => setSheetInput(e.target.value)}
                          placeholder="https://docs.google.com/spreadsheets/d/e/.../pub?output=csv"
                          className="w-full px-3.5 py-2 bg-[#060709] border border-[#242C3B] text-sm text-white focus:outline-none focus:border-[#D4943A]"
                        />
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateSettings({
                              ...settings,
                              sheetCsvUrl: sheetInput.trim(),
                            });
                            void onSyncSheet(sheetInput.trim());
                          }}
                          disabled={syncStatus === 'loading'}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-[#A82026] hover:bg-[#BF262D] disabled:opacity-60 text-white text-xs font-medium transition-colors cursor-pointer"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${
                              syncStatus === 'loading' ? 'animate-spin' : ''
                            }`}
                          />
                          <span>Save &amp; Sync Sheet</span>
                        </button>
                      </div>

                      <div className="p-3 bg-[#0D1017] border border-[#1E2532] text-xs text-[#9DA9BA]">
                        <span className="text-[#D4943A] font-medium">
                          Current Source:
                        </span>{' '}
                        {syncMessage}
                      </div>
                    </div>
                  )}

                  {activeTab === 'backup' && (
                    <div className="space-y-6">
                      <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-white">
                          JSON Export &amp; Import
                        </h3>
                        <p className="text-xs text-[#9DA9BA] leading-relaxed">
                          Back up your local portfolio configuration or move it
                          between browsers using JSON snapshots.
                        </p>

                        <div className="flex flex-wrap gap-2.5">
                          <button
                            type="button"
                            onClick={handleExportJson}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-[#141923] hover:bg-[#1D2534] border border-[#2A3346] text-xs font-medium text-white transition-colors cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5 text-[#D4943A]" />
                            <span>Export JSON</span>
                          </button>

                          <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#141923] hover:bg-[#1D2534] border border-[#2A3346] text-xs font-medium text-white transition-colors cursor-pointer">
                            <Upload className="w-3.5 h-3.5 text-[#6E8CA8]" />
                            <span>Import JSON</span>
                            <input
                              type="file"
                              accept="application/json,.json"
                              onChange={handleImportFile}
                              className="sr-only"
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() => {
                              onResetDefaults();
                              setFeedback('Restored default portfolio projects.');
                            }}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-[#0D1017] hover:bg-[#181E2B] border border-[#252D3D] text-xs font-medium text-[#C8D0DC] transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Reset Defaults</span>
                          </button>
                        </div>
                      </div>

                      <div className="pt-5 border-t border-[#1A202B] space-y-3">
                        <h3 className="text-sm font-semibold text-white">
                          Optional Passcode Protection
                        </h3>
                        <p className="text-xs text-[#9DA9BA] leading-relaxed">
                          Protect this Studio Admin drawer locally in your
                          browser with a passcode.
                        </p>
                        <div className="flex items-center gap-2">
                          <input
                            type="password"
                            value={newPasscode}
                            onChange={(e) => setNewPasscode(e.target.value)}
                            placeholder="Set passcode (e.g. 2049)"
                            className="flex-1 px-3 py-2 bg-[#060709] border border-[#242C3B] text-xs text-white focus:outline-none focus:border-[#D4943A]"
                          />
                          {settings.passcodeEnabled ? (
                            <button
                              type="button"
                              onClick={() => {
                                onUpdateSettings({
                                  ...settings,
                                  passcodeEnabled: false,
                                  passcode: '',
                                });
                                setNewPasscode('');
                                setFeedback('Passcode lock disabled.');
                              }}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#141923] border border-[#2A3346] text-xs text-white cursor-pointer"
                            >
                              <Unlock className="w-3.5 h-3.5" />
                              <span>Disable</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (!newPasscode.trim()) {
                                  setFeedback('Enter a passcode before enabling.');
                                  return;
                                }
                                onUpdateSettings({
                                  ...settings,
                                  passcodeEnabled: true,
                                  passcode: newPasscode.trim(),
                                });
                                setFeedback('Passcode lock enabled.');
                              }}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#A82026] text-xs text-white cursor-pointer"
                            >
                              <Lock className="w-3.5 h-3.5" />
                              <span>Enable Lock</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
