import type { PortfolioProject } from '../types/portfolio';

/**
 * Parses an RFC-4180 compliant CSV string into a 2D array of trimmed strings.
 */
export function parseCsvMatrix(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  const normalized = csvText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  for (let i = 0; i < normalized.length; i += 1) {
    const char = normalized[i];
    const nextChar = normalized[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentCell += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentCell += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if (char === '\n') {
      currentRow.push(currentCell.trim());
      if (currentRow.some((cell) => cell.length > 0)) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += char;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    if (currentRow.some((cell) => cell.length > 0)) {
      rows.push(currentRow);
    }
  }

  return rows;
}

function slugify(input: string, index: number): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return base ? `${base}-${index}` : `sheet-project-${index}`;
}

function parseBooleanFlag(value: string | undefined): boolean {
  if (!value) return false;
  const cleaned = value.trim().toLowerCase();
  return ['true', '1', 'yes', 'y', 'featured'].includes(cleaned);
}

/**
 * Maps published Google Sheet CSV rows with columns:
 * Title, Category, Description, Tools, Thumbnail_URL, Live_App_URL, Featured
 */
export function parseGoogleSheetCsv(csvText: string): PortfolioProject[] {
  const matrix = parseCsvMatrix(csvText);
  if (matrix.length < 2) {
    return [];
  }

  const headers = matrix[0].map((h) =>
    h.toLowerCase().replace(/[\s_-]+/g, '')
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
      'CSV header must include a "Title" column (expected: Title, Category, Description, Tools, Thumbnail_URL, Live_App_URL, Featured).'
    );
  }

  const projects: PortfolioProject[] = [];

  for (let i = 1; i < matrix.length; i += 1) {
    const row = matrix[i];
    const title = row[titleIdx] || '';
    if (!title) continue;

    const rawTools = toolsIdx >= 0 ? row[toolsIdx] || '' : '';
    const tools = rawTools
      .split(/[,|/;·]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    projects.push({
      id: slugify(title, i),
      title,
      category:
        (categoryIdx >= 0 && row[categoryIdx]) || '3D Web Experience',
      description:
        (descIdx >= 0 && row[descIdx]) ||
        'Interactive 3D showcase project imported from Google Sheets.',
      tools: tools.length > 0 ? tools : ['Three.js', 'Blender'],
      thumbnailUrl: thumbIdx >= 0 ? row[thumbIdx] || '' : '',
      liveAppUrl: liveIdx >= 0 ? row[liveIdx] || '' : '',
      featured: featuredIdx >= 0 ? parseBooleanFlag(row[featuredIdx]) : i === 1,
      source: 'sheet',
      year: new Date().getFullYear().toString(),
    });
  }

  return projects;
}

export function exportProjectsToJson(projects: PortfolioProject[]): string {
  return JSON.stringify(projects, null, 2);
}

export function parseImportedProjectsJson(rawJson: string): PortfolioProject[] {
  const parsed = JSON.parse(rawJson);
  if (!Array.isArray(parsed)) {
    throw new Error('JSON file must contain an array of project objects.');
  }

  return parsed
    .filter((item) => item && typeof item.title === 'string' && item.title.trim())
    .map((item, idx) => ({
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id
          : slugify(item.title, idx + 1),
      title: String(item.title).trim(),
      category: String(item.category || '3D Web Experience').trim(),
      description: String(item.description || '').trim(),
      tools: Array.isArray(item.tools)
        ? item.tools.map((t: unknown) => String(t).trim()).filter(Boolean)
        : String(item.tools || '')
            .split(/[,|/;·]+/)
            .map((t) => t.trim())
            .filter(Boolean),
      thumbnailUrl: String(item.thumbnailUrl || item.Thumbnail_URL || '').trim(),
      liveAppUrl: String(item.liveAppUrl || item.Live_App_URL || '').trim(),
      featured: Boolean(item.featured),
      source: 'local',
      coordinates:
        typeof item.coordinates === 'string' ? item.coordinates : undefined,
      year: typeof item.year === 'string' ? item.year : '2026',
    }));
}
