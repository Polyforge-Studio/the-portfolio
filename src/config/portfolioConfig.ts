import type { PortfolioProject } from '../types/portfolio';

/**
 * GOOGLE SHEETS CMS CONFIGURATION
 * -------------------------------------------------------------------------
 * 1. In Google Sheets, go to File -> Share -> Publish to web.
 * 2. Choose your sheet tab and select "Comma-separated values (.csv)".
 * 3. Paste the published CSV URL into GOOGLE_SHEET_CSV_URL below.
 *
 * Expected columns (first row headers):
 * Title, Category, Description, Tools, Thumbnail_URL, Live_App_URL, Featured
 */
export const GOOGLE_SHEET_CSV_URL = '';

/**
 * ATMOSPHERIC AUDIO CONFIGURATION
 * -------------------------------------------------------------------------
 * Drop your custom Max Payne-style melancholic cello/piano MP3 into:
 *   public/audio/noir-theme.mp3
 * It will resolve at /audio/noir-theme.mp3 automatically.
 */
export const AUDIO_CONFIG = {
  themePath: '/audio/noir-theme.mp3',
  defaultVolume: 0.45,
};

export const HERO_ATELIER_IMAGE =
  '/src/assets/images/hero_noir_atelier_1797331564209.jpg';

/**
 * CLEAN FALLBACK PORTFOLIO DATA
 * Used automatically when GOOGLE_SHEET_CSV_URL is empty or unreachable.
 */
export const DEFAULT_PROJECTS: PortfolioProject[] = [
  {
    id: 'the-dome-hilltop-dining',
    title: 'The Dome — Panoramic Hilltop Dining',
    category: '3D Web Experience',
    description:
      'An interactive 3D architectural restaurant prototype perched above misty coastal ridges. Built for real-time spatial walkthroughs, dynamic atmospheric lighting, and geodesic structural inspection directly in the browser.',
    tools: ['Blender', 'Three.js', 'React', 'Google AI Studio'],
    thumbnailUrl: '/src/assets/images/project_the_dome_1797331564858.jpg',
    liveAppUrl: '',
    featured: true,
    source: 'default',
    coordinates: '47.6062° N · 122.3321° W',
    year: '2026',
  },
  {
    id: 'valkyrie-precinct-alley',
    title: 'Valkyrie Precinct — Rain-Slicked Noir Alley',
    category: 'Game Environment',
    description:
      'Early-2000s urban neo-noir level study featuring wet cobblestone shader reflections, volumetric steam vents, modular brick facades, and low-key crimson-to-sodium lighting contrast.',
    tools: ['Unreal Engine 5', 'Blender', 'Substance 3D Painter'],
    thumbnailUrl: '/src/assets/images/project_valkyrie_alley_1797331564744.jpg',
    liveAppUrl: '',
    featured: false,
    source: 'default',
    coordinates: '40.7128° N · 74.0060° W',
    year: '2026',
  },
  {
    id: 'arkham-recon-drone',
    title: 'Reconnaissance Rig & Optical Gimbal',
    category: '3D Model',
    description:
      'Sub-millimeter hard-surface 3D asset crafted with clean quad topology, baked 4K PBR normal maps, carbon-fiber weave shaders, and articulated dual-axis optical turret rigging.',
    tools: ['Blender', 'HardOps', 'Marmoset Toolbag', 'Substance Painter'],
    thumbnailUrl: '/src/assets/images/project_tactical_drone_1797331562612.jpg',
    liveAppUrl: '',
    featured: false,
    source: 'default',
    coordinates: '51.5074° N · 0.1278° W',
    year: '2025',
  },
  {
    id: 'kowloon-sublevel-09',
    title: 'Kowloon Sub-Level 09 Transit',
    category: 'Game Environment',
    description:
      'Brutalist subterranean concrete transit station with real-time planar puddle reflections, modular steel catwalks, overhead HVAC assemblies, and cold fluorescent bounce lighting.',
    tools: ['Unity', 'Blender', 'Custom HLSL Shaders'],
    thumbnailUrl: '/src/assets/images/project_kowloon_sublevel_1797331564236.jpg',
    liveAppUrl: '',
    featured: false,
    source: 'default',
    coordinates: '22.3193° N · 114.1694° E',
    year: '2025',
  },
  {
    id: 'chronograph-mk4-caliper',
    title: 'Chronograph Mk.IV — Mechanical Caliper',
    category: '3D Web Experience',
    description:
      'Interactive macro mechanical showcase pairing skeletonized obsidian watchmaking geometry with brushed brass gear trains and real-time exploded-view camera choreography.',
    tools: ['Three.js', 'GLSL', 'Blender', 'TypeScript'],
    thumbnailUrl: '/src/assets/images/project_chronograph_mk4_1797331566578.jpg',
    liveAppUrl: '',
    featured: false,
    source: 'default',
    coordinates: '46.2044° N · 6.1432° E',
    year: '2025',
  },
];
