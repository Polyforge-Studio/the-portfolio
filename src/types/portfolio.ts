export type ProjectCategory =
  | 'All'
  | '3D Web Experience'
  | 'Game Environment'
  | '3D Model';

export interface PortfolioProject {
  id: string;
  title: string;
  category: Exclude<ProjectCategory, 'All'> | string;
  description: string;
  tools: string[];
  thumbnailUrl: string;
  liveAppUrl: string;
  featured: boolean;
  source: 'default' | 'sheet' | 'local';
  coordinates?: string;
  year?: string;
}

export interface StudioAdminSettings {
  sheetCsvUrl: string;
  passcodeEnabled: boolean;
  passcode: string;
}

export type CmsSyncStatus = 'fallback' | 'loading' | 'synced' | 'error';
