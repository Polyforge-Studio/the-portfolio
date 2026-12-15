import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import type { PortfolioProject } from '../types/portfolio';

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/spreadsheets',
  'https://www.googleapis.com/auth/spreadsheets.readonly',
] as const;

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
WORKSPACE_SCOPES.forEach((scope) => provider.addScope(scope));

// Strictly in-memory token cache (never persisted in localStorage or sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;

export interface DriveSpreadsheetFile {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface SpreadsheetTabInfo {
  sheetId: number;
  title: string;
}

export class WorkspaceUnauthorizedError extends Error {
  constructor(message = 'Google session expired. Please sign in again.') {
    super(message);
    this.name = 'WorkspaceUnauthorizedError';
  }
}

export function initWorkspaceAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthSignedOut?: () => void
) {
  return onAuthStateChanged(auth, (user) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthSignedOut?.();
      }
    } else {
      cachedAccessToken = null;
      onAuthSignedOut?.();
    }
  });
}

export async function signInWithGoogleWorkspace(): Promise<{
  user: User;
  accessToken: string;
}> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Failed to retrieve Google Workspace access token.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export async function signOutGoogleWorkspace(): Promise<void> {
  await auth.signOut();
  cachedAccessToken = null;
}

export function getCachedWorkspaceToken(): string | null {
  return cachedAccessToken;
}

export function clearCachedWorkspaceToken(): void {
  cachedAccessToken = null;
}

async function workspaceFetch<T>(url: string, accessToken: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers || {}),
    },
  });

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new WorkspaceUnauthorizedError();
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(
      `Google Workspace API error (${res.status}): ${errText || res.statusText}`
    );
  }

  return (await res.json()) as T;
}

export async function listUserSpreadsheets(
  accessToken: string
): Promise<DriveSpreadsheetFile[]> {
  const query = encodeURIComponent(
    "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,modifiedTime,webViewLink)&orderBy=modifiedTime%20desc&pageSize=30`;
  const data = await workspaceFetch<{ files?: DriveSpreadsheetFile[] }>(
    url,
    accessToken
  );
  return data.files || [];
}

export async function getSpreadsheetTabs(
  accessToken: string,
  spreadsheetId: string
): Promise<{ title: string; tabs: SpreadsheetTabInfo[] }> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}?fields=properties.title,sheets(properties(sheetId,title))`;
  const data = await workspaceFetch<{
    properties?: { title?: string };
    sheets?: Array<{ properties?: { sheetId?: number; title?: string } }>;
  }>(url, accessToken);

  const tabs: SpreadsheetTabInfo[] = (data.sheets || [])
    .map((s) => ({
      sheetId: s.properties?.sheetId ?? 0,
      title: s.properties?.title || 'Sheet1',
    }))
    .filter((t) => Boolean(t.title));

  return {
    title: data.properties?.title || 'Untitled Spreadsheet',
    tabs,
  };
}

function slugify(input: string, index: number): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return base ? `${base}-${index}` : `sheet-project-${index}`;
}

export async function readSheetAsProjects(
  accessToken: string,
  spreadsheetId: string,
  tabTitle: string
): Promise<PortfolioProject[]> {
  const range = encodeURIComponent(tabTitle);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${range}`;
  const data = await workspaceFetch<{ values?: string[][] }>(url, accessToken);
  const rows = data.values || [];

  if (rows.length < 2) {
    return [];
  }

  const headers = rows[0].map((h) =>
    String(h || '')
      .toLowerCase()
      .replace(/[\s_-]+/g, '')
  );

  const findCol = (aliases: string[]) =>
    headers.findIndex((h) => aliases.includes(h));

  const titleIdx = findCol(['title', 'name', 'projecttitle']);
  const categoryIdx = findCol(['category', 'type', 'discipline']);
  const descIdx = findCol(['description', 'summary', 'details']);
  const toolsIdx = findCol(['tools', 'techstack', 'stack', 'tech']);
  const thumbIdx = findCol(['thumbnailurl', 'thumbnail', 'image', 'imageurl']);
  const liveIdx = findCol(['liveappurl', 'liveurl', 'url', 'link', 'appurl']);
  const featuredIdx = findCol(['featured', 'isfeatured', 'pinned']);

  if (titleIdx === -1) {
    throw new Error(
      'Selected sheet tab must include a "Title" header column (Title, Category, Description, Tools, Thumbnail_URL, Live_App_URL, Featured).'
    );
  }

  const mapped: PortfolioProject[] = [];
  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    const title = String(row[titleIdx] || '').trim();
    if (!title) continue;

    const rawTools = toolsIdx >= 0 ? String(row[toolsIdx] || '') : '';
    const tools = rawTools
      .split(/[,|/;·]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    const rawFeatured =
      featuredIdx >= 0 ? String(row[featuredIdx] || '').trim().toLowerCase() : '';

    mapped.push({
      id: slugify(title, i),
      title,
      category:
        (categoryIdx >= 0 && String(row[categoryIdx] || '').trim()) ||
        '3D Web Experience',
      description:
        (descIdx >= 0 && String(row[descIdx] || '').trim()) ||
        'Interactive 3D project synced from Google Sheets.',
      tools: tools.length > 0 ? tools : ['Three.js', 'Blender'],
      thumbnailUrl: thumbIdx >= 0 ? String(row[thumbIdx] || '').trim() : '',
      liveAppUrl: liveIdx >= 0 ? String(row[liveIdx] || '').trim() : '',
      featured: ['true', '1', 'yes', 'y', 'featured'].includes(rawFeatured),
      source: 'sheet',
      year: new Date().getFullYear().toString(),
    });
  }

  return mapped;
}

export async function createPortfolioSpreadsheet(
  accessToken: string,
  spreadsheetTitle: string,
  projects: PortfolioProject[]
): Promise<{ spreadsheetId: string; title: string; tabTitle: string }> {
  const created = await workspaceFetch<{
    spreadsheetId: string;
    properties?: { title?: string };
    sheets?: Array<{ properties?: { title?: string } }>;
  }>('https://sheets.googleapis.com/v4/spreadsheets', accessToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      properties: { title: spreadsheetTitle || 'Aayan JF Portfolio CMS' },
      sheets: [{ properties: { title: 'Projects' } }],
    }),
  });

  const tabTitle = created.sheets?.[0]?.properties?.title || 'Projects';
  await writeProjectsToSheet(
    accessToken,
    created.spreadsheetId,
    tabTitle,
    projects
  );

  return {
    spreadsheetId: created.spreadsheetId,
    title: created.properties?.title || spreadsheetTitle,
    tabTitle,
  };
}

export async function writeProjectsToSheet(
  accessToken: string,
  spreadsheetId: string,
  tabTitle: string,
  projects: PortfolioProject[]
): Promise<void> {
  const values: string[][] = [
    [
      'Title',
      'Category',
      'Description',
      'Tools',
      'Thumbnail_URL',
      'Live_App_URL',
      'Featured',
    ],
    ...projects.map((p) => [
      p.title,
      p.category,
      p.description,
      p.tools.join(', '),
      p.thumbnailUrl,
      p.liveAppUrl,
      p.featured ? 'TRUE' : 'FALSE',
    ]),
  ];

  // Clear existing range first so deleted items don't leave trailing rows
  const clearUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${encodeURIComponent(tabTitle)}:clear`;
  await workspaceFetch(clearUrl, accessToken, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });

  const updateUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    spreadsheetId
  )}/values/${encodeURIComponent(tabTitle)}!A1?valueInputOption=USER_ENTERED`;
  await workspaceFetch(updateUrl, accessToken, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ values }),
  });
}
