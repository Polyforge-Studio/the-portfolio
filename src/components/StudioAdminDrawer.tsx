import {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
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
  FileSpreadsheet,
  LogOut,
  AlertTriangle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { User } from 'firebase/auth';
import type {
  CmsSyncStatus,
  PortfolioProject,
  StudioAdminSettings,
} from '../types/portfolio';
import {
  exportProjectsToJson,
  parseImportedProjectsJson,
} from '../utils/csvParser';
import {
  initWorkspaceAuth,
  signInWithGoogleWorkspace,
  signOutGoogleWorkspace,
  listUserSpreadsheets,
  getSpreadsheetTabs,
  readSheetAsProjects,
  createPortfolioSpreadsheet,
  writeProjectsToSheet,
  WorkspaceUnauthorizedError,
  type DriveSpreadsheetFile,
  type SpreadsheetTabInfo,
} from '../services/googleWorkspaceSheets';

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
  onApplyWorkspaceProjects: (
    sheetProjects: PortfolioProject[],
    sheetLabel: string
  ) => void;
  onResetDefaults: () => void;
}

type AdminTab = 'editor' | 'list' | 'sheets' | 'backup';

interface PendingMutation {
  type: 'create' | 'overwrite';
  title: string;
  description: string;
  onConfirm: () => Promise<void>;
}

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
  onApplyWorkspaceProjects,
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

  // Google Workspace OAuth & Sheets API state
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [driveFiles, setDriveFiles] = useState<DriveSpreadsheetFile[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [selectedSpreadsheetId, setSelectedSpreadsheetId] = useState('');
  const [selectedSpreadsheetName, setSelectedSpreadsheetName] = useState('');
  const [tabs, setTabs] = useState<SpreadsheetTabInfo[]>([]);
  const [selectedTabTitle, setSelectedTabTitle] = useState('');
  const [workspaceBusy, setWorkspaceBusy] = useState(false);
  const [newSheetTitle, setNewSheetTitle] = useState('Aayan JF Portfolio CMS');
  const [pendingMutation, setPendingMutation] =
    useState<PendingMutation | null>(null);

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
    const unsubscribe = initWorkspaceAuth(
      (signedInUser, token) => {
        setGoogleUser(signedInUser);
        setAccessToken(token);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setGoogleUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
        setDriveFiles([]);
        setTabs([]);
        setSelectedSpreadsheetId('');
        setSelectedTabTitle('');
      }
    );
    return unsubscribe;
  }, []);

  const loadDriveSpreadsheets = useCallback(async (token: string) => {
    setLoadingFiles(true);
    setAuthError(null);
    try {
      const files = await listUserSpreadsheets(token);
      setDriveFiles(files);
      if (files.length > 0) {
        setSelectedSpreadsheetId(files[0].id);
        setSelectedSpreadsheetName(files[0].name);
      } else {
        setSelectedSpreadsheetId('');
        setSelectedSpreadsheetName('');
        setTabs([]);
        setSelectedTabTitle('');
      }
    } catch (err) {
      if (err instanceof WorkspaceUnauthorizedError) {
        setNeedsAuth(true);
        setAccessToken(null);
        setAuthError(err.message);
      } else {
        setAuthError(
          err instanceof Error
            ? err.message
            : 'Unable to load Google Sheets from Drive.'
        );
      }
    } finally {
      setLoadingFiles(false);
    }
  }, []);

  useEffect(() => {
    if (selectedSpreadsheetId && accessToken && !needsAuth) {
      let cancelled = false;
      (async () => {
        try {
          const meta = await getSpreadsheetTabs(
            accessToken,
            selectedSpreadsheetId
          );
          if (cancelled) return;
          setSelectedSpreadsheetName(meta.title);
          setTabs(meta.tabs);
          setSelectedTabTitle(meta.tabs[0]?.title || '');
        } catch (err) {
          if (cancelled) return;
          if (err instanceof WorkspaceUnauthorizedError) {
            setNeedsAuth(true);
            setAccessToken(null);
            setAuthError(err.message);
          } else {
            setFeedback(
              err instanceof Error ? err.message : 'Failed to inspect sheet tabs.'
            );
          }
        }
      })();
      return () => {
        cancelled = true;
      };
    }
  }, [selectedSpreadsheetId, accessToken, needsAuth]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pendingMutation) {
          setPendingMutation(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, pendingMutation, onClose]);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const result = await signInWithGoogleWorkspace();
      setGoogleUser(result.user);
      setAccessToken(result.accessToken);
      setNeedsAuth(false);
      await loadDriveSpreadsheets(result.accessToken);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or blocked.'
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handlePullWorkspaceSheet = async () => {
    if (!accessToken || !selectedSpreadsheetId || !selectedTabTitle) return;
    setWorkspaceBusy(true);
    setFeedback('');
    try {
      const pulled = await readSheetAsProjects(
        accessToken,
        selectedSpreadsheetId,
        selectedTabTitle
      );
      if (pulled.length === 0) {
        setFeedback(
          `No project rows found in "${selectedSpreadsheetName} (${selectedTabTitle})".`
        );
        return;
      }
      onApplyWorkspaceProjects(
        pulled,
        `${selectedSpreadsheetName} · ${selectedTabTitle}`
      );
      setFeedback(
        `Loaded ${pulled.length} projects from "${selectedSpreadsheetName}" (${selectedTabTitle}).`
      );
    } catch (err) {
      if (err instanceof WorkspaceUnauthorizedError) {
        setNeedsAuth(true);
        setAccessToken(null);
        setAuthError(err.message);
      } else {
        setFeedback(
          err instanceof Error ? err.message : 'Failed to read Google Sheet.'
        );
      }
    } finally {
      setWorkspaceBusy(false);
    }
  };

  const requestOverwriteSheet = () => {
    if (!accessToken || !selectedSpreadsheetId || !selectedTabTitle) return;
    setPendingMutation({
      type: 'overwrite',
      title: 'Overwrite Google Sheet Tab?',
      description: `This will replace all existing cells in "${selectedSpreadsheetName}" (tab: "${selectedTabTitle}") with your ${projects.length} current portfolio project(s).`,
      onConfirm: async () => {
        setWorkspaceBusy(true);
        try {
          await writeProjectsToSheet(
            accessToken,
            selectedSpreadsheetId,
            selectedTabTitle,
            projects
          );
          setFeedback(
            `Updated "${selectedSpreadsheetName}" (${selectedTabTitle}) with ${projects.length} projects.`
          );
        } catch (err) {
          if (err instanceof WorkspaceUnauthorizedError) {
            setNeedsAuth(true);
            setAccessToken(null);
            setAuthError(err.message);
          } else {
            setFeedback(
              err instanceof Error
                ? err.message
                : 'Failed to update Google Sheet.'
            );
          }
        } finally {
          setWorkspaceBusy(false);
        }
      },
    });
  };

  const requestCreatePortfolioSheet = () => {
    if (!accessToken) return;
    const title = newSheetTitle.trim() || 'Aayan JF Portfolio CMS';
    setPendingMutation({
      type: 'create',
      title: 'Create New Portfolio Google Sheet?',
      description: `This will create a new spreadsheet titled "${title}" in your Google Drive and populate it with ${projects.length} current portfolio project(s).`,
      onConfirm: async () => {
        setWorkspaceBusy(true);
        try {
          const created = await createPortfolioSpreadsheet(
            accessToken,
            title,
            projects
          );
          await loadDriveSpreadsheets(accessToken);
          setSelectedSpreadsheetId(created.spreadsheetId);
          setFeedback(
            `Created "${created.title}" in Google Drive with ${projects.length} projects.`
          );
        } catch (err) {
          if (err instanceof WorkspaceUnauthorizedError) {
            setNeedsAuth(true);
            setAccessToken(null);
            setAuthError(err.message);
          } else {
            setFeedback(
              err instanceof Error
                ? err.message
                : 'Failed to create Google Sheet.'
            );
          }
        } finally {
          setWorkspaceBusy(false);
        }
      },
    });
  };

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
          className="fixed inset-0 z-50 flex justify-end bg-[#07090d]/75 backdrop-blur-xs"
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
            className="w-full max-w-lg bg-[#0e121a]/92 backdrop-blur-md border-l border-[rgba(165,195,225,0.15)] h-full flex flex-col shadow-2xl relative"
          >
            {/* Header */}
            <div className="px-6 py-4 bg-[#151b26]/80 border-b border-[rgba(165,195,225,0.15)] flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-[#5c8ab8]">Studio Admin</p>
                <h2 className="font-display text-xl font-bold text-[#e6edf5]">
                  Project &amp; Google Sheets CMS
                </h2>
              </div>

              <div className="flex items-center gap-2">
                {settings.passcodeEnabled && unlockedSession && (
                  <button
                    type="button"
                    onClick={() => setUnlockedSession(false)}
                    className="p-2 bg-[#151b26] hover:bg-[#1e2636] border border-[rgba(165,195,225,0.15)] text-[#8fa3b8] hover:text-[#e6edf5] transition-colors cursor-pointer"
                    title="Lock Studio Admin"
                    aria-label="Lock Studio Admin"
                  >
                    <Lock className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 bg-[#151b26] hover:bg-[#1e2636] border border-[rgba(165,195,225,0.15)] text-[#e6edf5] transition-colors cursor-pointer"
                  aria-label="Close Studio Admin"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {!unlockedSession ? (
              <div className="p-6 flex-1 flex flex-col justify-center">
                <div className="p-6 bg-[#151b26] border border-[rgba(165,195,225,0.15)]">
                  <div className="flex items-center gap-2 text-[#5c8ab8] text-sm font-medium">
                    <Lock className="w-4 h-4" />
                    <span>Studio Admin Locked</span>
                  </div>
                  <p className="mt-2 text-xs text-[#8fa3b8] leading-relaxed">
                    Enter your local passcode to edit projects, update live
                    URLs, or manage Google Sheets integration.
                  </p>
                  <form onSubmit={handleUnlock} className="mt-4 space-y-3">
                    <input
                      type="password"
                      value={pinAttempt}
                      onChange={(e) => setPinAttempt(e.target.value)}
                      placeholder="Enter passcode"
                      className="w-full px-3.5 py-2.5 bg-[#07090d] border border-[rgba(165,195,225,0.15)] text-sm text-[#e6edf5] focus:outline-none focus:border-[#5c8ab8]"
                    />
                    {feedback && (
                      <p className="text-xs text-[#e86b70]">{feedback}</p>
                    )}
                    <button
                      type="submit"
                      className="w-full py-2.5 bg-[#b8292f] hover:bg-[#cc3138] text-white text-sm font-medium transition-colors cursor-pointer"
                    >
                      Unlock Drawer
                    </button>
                  </form>
                </div>
              </div>
            ) : (
              <>
                {/* Navigation Tabs */}
                <div className="px-6 py-2.5 bg-[#07090d]/70 border-b border-[rgba(165,195,225,0.15)] flex items-center gap-1 overflow-x-auto">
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
                          ? 'bg-[#b8292f] text-white'
                          : 'text-[#8fa3b8] hover:text-[#e6edf5]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* Drawer Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-5">
                  {feedback && (
                    <div className="px-3.5 py-2.5 bg-[#151b26] border border-[#5c8ab8]/40 text-xs text-[#e6edf5] flex items-center justify-between gap-2">
                      <span>{feedback}</span>
                      <button
                        type="button"
                        onClick={() => setFeedback('')}
                        className="text-[#8fa3b8] hover:text-[#e6edf5] cursor-pointer"
                        aria-label="Dismiss notice"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {activeTab === 'editor' && (
                    <form onSubmit={handleSubmitProject} className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-[#e6edf5]">
                          {form.id ? 'Edit Project Entry' : 'Add New Project'}
                        </h3>
                        {form.id && (
                          <button
                            type="button"
                            onClick={() => setForm(EMPTY_FORM)}
                            className="text-xs text-[#5c8ab8] hover:underline cursor-pointer"
                          >
                            Clear / New Entry
                          </button>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs text-[#8fa3b8] mb-1.5">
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
                          className="w-full px-3.5 py-2 bg-[#07090d] border border-[rgba(165,195,225,0.15)] text-sm text-[#e6edf5] focus:outline-none focus:border-[#5c8ab8]"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs text-[#8fa3b8] mb-1.5">
                            Category
                          </label>
                          <select
                            value={form.category}
                            onChange={(e) =>
                              setForm((f) => ({ ...f, category: e.target.value }))
                            }
                            className="w-full px-3 py-2 bg-[#07090d] border border-[rgba(165,195,225,0.15)] text-sm text-[#e6edf5] focus:outline-none focus:border-[#5c8ab8]"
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
                          <label className="block text-xs text-[#8fa3b8] mb-1.5">
                            Tools / Stack (comma-separated)
                          </label>
                          <input
                            type="text"
                            value={form.toolsText}
                            onChange={(e) =>
                              setForm((f) => ({ ...f, toolsText: e.target.value }))
                            }
                            placeholder="Blender, Three.js, React"
                            className="w-full px-3.5 py-2 bg-[#07090d] border border-[rgba(165,195,225,0.15)] text-sm text-[#e6edf5] focus:outline-none focus:border-[#5c8ab8]"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs text-[#8fa3b8] mb-1.5">
                          Live Interactive App URL (for iframe Viewport)
                        </label>
                        <input
                          type="url"
                          value={form.liveAppUrl}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, liveAppUrl: e.target.value }))
                          }
                          placeholder="https://your-published-3d-app.web.app"
                          className="w-full px-3.5 py-2 bg-[#07090d] border border-[rgba(165,195,225,0.15)] text-sm text-[#e6edf5] focus:outline-none focus:border-[#5c8ab8]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-[#8fa3b8] mb-1.5">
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
                          className="w-full px-3.5 py-2 bg-[#07090d] border border-[rgba(165,195,225,0.15)] text-sm text-[#e6edf5] focus:outline-none focus:border-[#5c8ab8]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-[#8fa3b8] mb-1.5">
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
                          className="w-full px-3.5 py-2 bg-[#07090d] border border-[rgba(165,195,225,0.15)] text-sm text-[#e6edf5] focus:outline-none focus:border-[#5c8ab8]"
                        />
                      </div>

                      <label className="flex items-center gap-2.5 text-xs text-[#e6edf5] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={form.featured}
                          onChange={(e) =>
                            setForm((f) => ({ ...f, featured: e.target.checked }))
                          }
                          className="accent-[#b8292f] w-4 h-4"
                        />
                        <span>Mark as Featured Case File</span>
                      </label>

                      <button
                        type="submit"
                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#b8292f] hover:bg-[#cc3138] text-white text-sm font-medium transition-colors cursor-pointer"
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
                          className="p-3.5 bg-[#151b26] border border-[rgba(165,195,225,0.15)] flex items-start justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#e6edf5] truncate">
                              {proj.title}
                            </p>
                            <p className="mt-0.5 text-xs text-[#8fa3b8] truncate">
                              {proj.category} · {proj.tools.join(' · ')}
                            </p>
                            <p className="mt-1 text-[11px] font-mono text-[#5c8ab8] truncate">
                              {proj.liveAppUrl || 'Built-in 3D preview active'}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onToggleFeatured(proj.id)}
                              className={`p-1.5 border transition-colors cursor-pointer ${
                                proj.featured
                                  ? 'bg-[#5c8ab8]/20 border-[#5c8ab8] text-[#5c8ab8]'
                                  : 'bg-[#0e121a] border-[rgba(165,195,225,0.15)] text-[#8fa3b8] hover:text-[#e6edf5]'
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
                              className="p-1.5 bg-[#0e121a] border border-[rgba(165,195,225,0.15)] text-[#8fa3b8] hover:text-[#e6edf5] transition-colors cursor-pointer"
                              title="Edit Project"
                              aria-label={`Edit ${proj.title}`}
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteProject(proj.id)}
                              className="p-1.5 bg-[#0e121a] border border-[rgba(165,195,225,0.15)] text-[#8fa3b8] hover:text-[#e86b70] transition-colors cursor-pointer"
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
                    <div className="space-y-6">
                      {/* Section 1: Authenticated Google Workspace Sheets & Drive */}
                      <div className="p-4 bg-[#151b26] border border-[rgba(165,195,225,0.15)] space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-sm font-semibold text-[#e6edf5] flex items-center gap-2">
                              <FileSpreadsheet className="w-4 h-4 text-[#5c8ab8]" />
                              <span>Google Sheets Workspace Sync</span>
                            </h3>
                            <p className="mt-1 text-xs text-[#8fa3b8] leading-relaxed">
                              Connect your Google account to browse Drive
                              spreadsheets, import portfolio rows, or push local
                              changes to a Google Sheet.
                            </p>
                          </div>
                        </div>

                        {isCheckingAuth ? (
                          <div className="py-4 text-xs text-[#8fa3b8]">
                            Checking Google session...
                          </div>
                        ) : needsAuth ? (
                          <div className="space-y-3 pt-1">
                            {authError && (
                              <p className="text-xs text-[#e86b70]">
                                {authError}
                              </p>
                            )}
                            <button
                              type="button"
                              onClick={handleGoogleSignIn}
                              disabled={isSigningIn}
                              className="gsi-material-button"
                            >
                              <div className="gsi-material-button-content-wrapper">
                                <div className="gsi-material-button-icon">
                                  <svg
                                    version="1.1"
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 48 48"
                                    style={{ display: 'block' }}
                                  >
                                    <path
                                      fill="#EA4335"
                                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                                    />
                                    <path
                                      fill="#4285F4"
                                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                                    />
                                    <path
                                      fill="#FBBC05"
                                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                                    />
                                    <path
                                      fill="#34A853"
                                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                                    />
                                  </svg>
                                </div>
                                <span className="gsi-material-button-contents">
                                  {isSigningIn
                                    ? 'Signing in...'
                                    : 'Sign in with Google'}
                                </span>
                              </div>
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-4">
                            {/* Connected Account Header */}
                            <div className="flex items-center justify-between gap-3 p-2.5 bg-[#0e121a] border border-[rgba(165,195,225,0.15)] text-xs">
                              <div className="min-w-0">
                                <p className="text-[#e6edf5] font-medium truncate">
                                  {googleUser?.displayName || 'Connected Account'}
                                </p>
                                <p className="text-[#8fa3b8] truncate">
                                  {googleUser?.email}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    accessToken &&
                                    void loadDriveSpreadsheets(accessToken)
                                  }
                                  disabled={loadingFiles}
                                  className="p-1.5 bg-[#151b26] border border-[rgba(165,195,225,0.15)] text-[#8fa3b8] hover:text-[#e6edf5] cursor-pointer"
                                  title="Refresh Drive Spreadsheets"
                                  aria-label="Refresh Drive spreadsheets"
                                >
                                  <RefreshCw
                                    className={`w-3.5 h-3.5 ${
                                      loadingFiles ? 'animate-spin' : ''
                                    }`}
                                  />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void signOutGoogleWorkspace()}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#151b26] border border-[rgba(165,195,225,0.15)] text-[#8fa3b8] hover:text-[#e6edf5] cursor-pointer"
                                >
                                  <LogOut className="w-3.5 h-3.5" />
                                  <span>Sign Out</span>
                                </button>
                              </div>
                            </div>

                            {loadingFiles ? (
                              <p className="text-xs text-[#8fa3b8]">
                                Loading spreadsheets from Google Drive...
                              </p>
                            ) : driveFiles.length === 0 ? (
                              <p className="text-xs text-[#8fa3b8]">
                                No Google Sheets found in Drive yet. Create one
                                below to export your portfolio schema.
                              </p>
                            ) : (
                              <div className="space-y-3">
                                <div>
                                  <label className="block text-xs text-[#8fa3b8] mb-1">
                                    Select Google Spreadsheet
                                  </label>
                                  <select
                                    value={selectedSpreadsheetId}
                                    onChange={(e) =>
                                      setSelectedSpreadsheetId(e.target.value)
                                    }
                                    className="w-full px-3 py-2 bg-[#07090d] border border-[rgba(165,195,225,0.15)] text-xs text-[#e6edf5] focus:outline-none focus:border-[#5c8ab8]"
                                  >
                                    {driveFiles.map((file) => (
                                      <option key={file.id} value={file.id}>
                                        {file.name}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                {tabs.length > 0 && (
                                  <div>
                                    <label className="block text-xs text-[#8fa3b8] mb-1">
                                      Sheet Tab
                                    </label>
                                    <select
                                      value={selectedTabTitle}
                                      onChange={(e) =>
                                        setSelectedTabTitle(e.target.value)
                                      }
                                      className="w-full px-3 py-2 bg-[#07090d] border border-[rgba(165,195,225,0.15)] text-xs text-[#e6edf5] focus:outline-none focus:border-[#5c8ab8]"
                                    >
                                      {tabs.map((tab) => (
                                        <option key={tab.sheetId} value={tab.title}>
                                          {tab.title}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                )}

                                <div className="flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={() => void handlePullWorkspaceSheet()}
                                    disabled={workspaceBusy || !selectedTabTitle}
                                    className="px-3.5 py-2 bg-[#5c8ab8] hover:bg-[#6b99c7] disabled:opacity-50 text-[#07090d] text-xs font-semibold transition-colors cursor-pointer"
                                  >
                                    Pull Rows into Portfolio
                                  </button>
                                  <button
                                    type="button"
                                    onClick={requestOverwriteSheet}
                                    disabled={workspaceBusy || !selectedTabTitle}
                                    className="px-3.5 py-2 bg-[#b8292f] hover:bg-[#cc3138] disabled:opacity-50 text-white text-xs font-medium transition-colors cursor-pointer"
                                  >
                                    Push Portfolio to Tab
                                  </button>
                                </div>
                              </div>
                            )}

                            {/* Create New Spreadsheet */}
                            <div className="pt-3 border-t border-[rgba(165,195,225,0.12)] space-y-2">
                              <label className="block text-xs text-[#8fa3b8]">
                                Or Create a New Portfolio Google Sheet
                              </label>
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  value={newSheetTitle}
                                  onChange={(e) =>
                                    setNewSheetTitle(e.target.value)
                                  }
                                  placeholder="Aayan JF Portfolio CMS"
                                  className="flex-1 px-3 py-2 bg-[#07090d] border border-[rgba(165,195,225,0.15)] text-xs text-[#e6edf5] focus:outline-none focus:border-[#5c8ab8]"
                                />
                                <button
                                  type="button"
                                  onClick={requestCreatePortfolioSheet}
                                  disabled={workspaceBusy}
                                  className="px-3 py-2 bg-[#0e121a] hover:bg-[#1a2230] border border-[rgba(165,195,225,0.15)] text-xs font-medium text-[#e6edf5] cursor-pointer whitespace-nowrap"
                                >
                                  Create Sheet
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Section 2: Public Published CSV URL Fallback */}
                      <div className="space-y-3 pt-2 border-t border-[rgba(165,195,225,0.15)]">
                        <div>
                          <h3 className="text-sm font-semibold text-[#e6edf5]">
                            Public Published CSV Feed (Visitor Read-Only)
                          </h3>
                          <p className="mt-1 text-xs text-[#8fa3b8] leading-relaxed">
                            For unauthenticated portfolio visitors, publish a
                            sheet tab as CSV (File → Share → Publish to web →
                            CSV) and paste the link below or into{' '}
                            <code className="font-mono text-[#5c8ab8]">
                              GOOGLE_SHEET_CSV_URL
                            </code>
                            .
                          </p>
                        </div>

                        <div className="p-2.5 bg-[#07090d] border border-[rgba(165,195,225,0.15)] text-[11px] font-mono text-[#8fa3b8] overflow-x-auto">
                          Title, Category, Description, Tools, Thumbnail_URL,
                          Live_App_URL, Featured
                        </div>

                        <input
                          type="url"
                          value={sheetInput}
                          onChange={(e) => setSheetInput(e.target.value)}
                          placeholder="https://docs.google.com/spreadsheets/d/e/.../pub?output=csv"
                          className="w-full px-3.5 py-2 bg-[#07090d] border border-[rgba(165,195,225,0.15)] text-sm text-[#e6edf5] focus:outline-none focus:border-[#5c8ab8]"
                        />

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
                          className="inline-flex items-center gap-2 px-4 py-2 bg-[#b8292f] hover:bg-[#cc3138] disabled:opacity-60 text-white text-xs font-medium transition-colors cursor-pointer"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${
                              syncStatus === 'loading' ? 'animate-spin' : ''
                            }`}
                          />
                          <span>Save &amp; Sync CSV</span>
                        </button>

                        <div className="p-3 bg-[#151b26] border border-[rgba(165,195,225,0.15)] text-xs text-[#8fa3b8]">
                          <span className="text-[#5c8ab8] font-medium">
                            Current Source:
                          </span>{' '}
                          {syncMessage}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'backup' && (
                    <div className="space-y-6">
                      <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-[#e6edf5]">
                          JSON Export &amp; Import
                        </h3>
                        <p className="text-xs text-[#8fa3b8] leading-relaxed">
                          Back up your local portfolio configuration or move it
                          between browsers using JSON snapshots.
                        </p>

                        <div className="flex flex-wrap gap-2.5">
                          <button
                            type="button"
                            onClick={handleExportJson}
                            className="inline-flex items-center gap-2 px-4 py-2 bg-[#151b26] hover:bg-[#1e2636] border border-[rgba(165,195,225,0.15)] text-xs font-medium text-[#e6edf5] transition-colors cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5 text-[#5c8ab8]" />
                            <span>Export JSON</span>
                          </button>

                          <label className="inline-flex items-center gap-2 px-4 py-2 bg-[#151b26] hover:bg-[#1e2636] border border-[rgba(165,195,225,0.15)] text-xs font-medium text-[#e6edf5] transition-colors cursor-pointer">
                            <Upload className="w-3.5 h-3.5 text-[#5c8ab8]" />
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
                            className="inline-flex items-center gap-2 px-4 py-2 bg-[#0e121a] hover:bg-[#151b26] border border-[rgba(165,195,225,0.15)] text-xs font-medium text-[#8fa3b8] hover:text-[#e6edf5] transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Reset Defaults</span>
                          </button>
                        </div>
                      </div>

                      <div className="pt-5 border-t border-[rgba(165,195,225,0.15)] space-y-3">
                        <h3 className="text-sm font-semibold text-[#e6edf5]">
                          Optional Passcode Protection
                        </h3>
                        <p className="text-xs text-[#8fa3b8] leading-relaxed">
                          Protect this Studio Admin drawer locally in your
                          browser with a passcode.
                        </p>
                        <div className="flex items-center gap-2">
                          <input
                            type="password"
                            value={newPasscode}
                            onChange={(e) => setNewPasscode(e.target.value)}
                            placeholder="Set passcode (e.g. 2049)"
                            className="flex-1 px-3 py-2 bg-[#07090d] border border-[rgba(165,195,225,0.15)] text-xs text-[#e6edf5] focus:outline-none focus:border-[#5c8ab8]"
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
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#151b26] border border-[rgba(165,195,225,0.15)] text-xs text-[#e6edf5] cursor-pointer"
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
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#b8292f] text-xs text-white cursor-pointer"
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

            {/* Explicit Confirmation Dialog for Google Sheets Mutations */}
            {pendingMutation && (
              <div
                className="absolute inset-0 z-50 flex items-center justify-center bg-[#07090d]/85 backdrop-blur-sm p-6"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-sheet-mutation-title"
              >
                <div className="w-full max-w-sm p-5 bg-[#151b26] border border-[rgba(165,195,225,0.22)] shadow-2xl space-y-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-[#b8292f] shrink-0 mt-0.5" />
                    <div>
                      <h4
                        id="confirm-sheet-mutation-title"
                        className="text-sm font-semibold text-[#e6edf5]"
                      >
                        {pendingMutation.title}
                      </h4>
                      <p className="mt-1.5 text-xs text-[#8fa3b8] leading-relaxed">
                        {pendingMutation.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setPendingMutation(null)}
                      className="px-3.5 py-2 bg-[#0e121a] hover:bg-[#1a2230] border border-[rgba(165,195,225,0.15)] text-xs font-medium text-[#e6edf5] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const action = pendingMutation.onConfirm;
                        setPendingMutation(null);
                        void action();
                      }}
                      className="px-4 py-2 bg-[#b8292f] hover:bg-[#cc3138] text-xs font-medium text-white cursor-pointer"
                    >
                      Confirm
                    </button>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
