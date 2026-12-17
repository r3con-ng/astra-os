import {
  BookOpen,
  Brain,
  Calculator,
  Code,
  FileText,
  Film,
  FlaskConical,
  Globe,
  Palette,
  PenTool,
  PlayCircle,
  Telescope,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type SoftwareCategory = 'Study' | 'Science' | 'Creative' | 'Essentials';

export interface CatalogItem {
  id: string;
  name: string;
  version: string;
  tagline: string;
  description: string;
  category: SoftwareCategory;
  sizeMb: number;
  icon: LucideIcon;
  /** CSS colour used for the icon tile background. */
  tint: string;
  tags: string[];
  featured?: boolean;
}

export const SOFTWARE_CATEGORIES: Array<'All' | SoftwareCategory> = ['All', 'Study', 'Science', 'Creative', 'Essentials'];

export const SOFTWARE_CATALOG: CatalogItem[] = [
  {
    id: 'python-study-pack',
    name: 'Python Study Pack',
    version: '3.12 (concept)',
    tagline: 'Everything a beginner needs to start coding.',
    description:
      'A curated bundle with Python, a friendly editor setup, sample programs and offline practice notes. In this demo it only appears in the catalogue — no interpreter is installed.',
    category: 'Study',
    sizeMb: 86,
    icon: Code,
    tint: '#4f7df3',
    tags: ['Python', 'Coding', 'Offline notes'],
    featured: true,
  },
  {
    id: 'recall-cards',
    name: 'Recall Cards',
    version: '2.1 (concept)',
    tagline: 'Turn notes into active-recall practice.',
    description:
      'Create short question-and-answer cards from any note and review them in five-minute sessions. Designed to work fully offline with no account.',
    category: 'Study',
    sizeMb: 18,
    icon: Brain,
    tint: '#a77bff',
    tags: ['Revision', 'Memory', 'Offline first'],
    featured: true,
  },
  {
    id: 'libreoffice-suite',
    name: 'Office Suite',
    version: '24.8 (concept)',
    tagline: 'Documents, spreadsheets and presentations.',
    description:
      'A full office suite for assignments, lab reports and charts. In a real Astra build this would be a standard Debian package; here the install is simulated.',
    category: 'Essentials',
    sizeMb: 312,
    icon: FileText,
    tint: '#e58a5c',
    tags: ['Writer', 'Sheets', 'Slides'],
  },
  {
    id: 'okular-reader',
    name: 'Document Reader',
    version: '24.08 (concept)',
    tagline: 'Read PDFs, EPUBs and textbooks calmly.',
    description:
      'Annotate PDFs, highlight important lines and keep your reading position across sessions. Great for long textbook chapters.',
    category: 'Study',
    sizeMb: 42,
    icon: BookOpen,
    tint: '#3fa6a0',
    tags: ['PDF', 'EPUB', 'Annotations'],
  },
  {
    id: 'krita-paint',
    name: 'Paint Studio',
    version: '5.2 (concept)',
    tagline: 'Illustration and digital painting.',
    description:
      'A brush engine for posters, diagrams and digital art. Works offline with tablet support in the planned real distribution.',
    category: 'Creative',
    sizeMb: 274,
    icon: Palette,
    tint: '#f27d9b',
    tags: ['Drawing', 'Posters', 'Brushes'],
  },
  {
    id: 'inkscape-vectors',
    name: 'Vector Studio',
    version: '1.3 (concept)',
    tagline: 'Diagrams, logos and printable charts.',
    description:
      'Draw clean vector posters and explanatory diagrams for projects and presentations, then export to SVG or PDF.',
    category: 'Creative',
    sizeMb: 148,
    icon: PenTool,
    tint: '#c08a4e',
    tags: ['SVG', 'Diagrams', 'Print'],
  },
  {
    id: 'video-editor',
    name: 'Video Editor',
    version: '24.08 (concept)',
    tagline: 'Cut class projects and short films.',
    description:
      'A timeline editor for short videos with simple transitions and subtitles — useful for digital literacy presentations.',
    category: 'Creative',
    sizeMb: 226,
    icon: Film,
    tint: '#7583f0',
    tags: ['Projects', 'Timeline', 'Subtitles'],
  },
  {
    id: 'kstars-atlas',
    name: 'Night Sky Atlas',
    version: '3.6 (concept)',
    tagline: 'Explore stars, planets and constellations.',
    description:
      'An interactive planetarium that works without internet. Wondering what the names of the dusk sky’s stars are? This would tell you.',
    category: 'Science',
    sizeMb: 198,
    icon: Telescope,
    tint: '#5b6ee1',
    tags: ['Astronomy', 'Physics', 'Interactive'],
  },
  {
    id: 'chemistry-lab',
    name: 'Periodic Table Lab',
    version: '24.08 (concept)',
    tagline: 'Elements, reactions and molecule viewer.',
    description:
      'A visual periodic table with element properties and a 3D molecule viewer for chemistry revision.',
    category: 'Science',
    sizeMb: 64,
    icon: FlaskConical,
    tint: '#3d9e83',
    tags: ['Chemistry', 'Molecules', 'Reference'],
  },
  {
    id: 'kgraph-atlas',
    name: 'Map & Atlas',
    version: '24.08 (concept)',
    tagline: 'Geography and map practice, offline.',
    description:
      'A friendly atlas for geography revision with maps, capitals and rivers. Works without a network connection.',
    category: 'Science',
    sizeMb: 88,
    icon: Globe,
    tint: '#3d9fd6',
    tags: ['Geography', 'Maps', 'Offline'],
  },
  {
    id: 'calculator-suite',
    name: 'Calculator Suite',
    version: '24.08 (concept)',
    tagline: 'Scientific calculator and unit converter.',
    description:
      'A scientific calculator, graph plotter and unit converter for physics and maths numericals.',
    category: 'Essentials',
    sizeMb: 12,
    icon: Calculator,
    tint: '#8a92b8',
    tags: ['Maths', 'Graphs', 'Units'],
  },
  {
    id: 'media-player',
    name: 'Media Player',
    version: '3.0 (concept)',
    tagline: 'Play lecture recordings and audio notes.',
    description:
      'A lightweight player for audio and video files, including recorded lectures shared by teachers.',
    category: 'Essentials',
    sizeMb: 54,
    icon: PlayCircle,
    tint: '#e27086',
    tags: ['Audio', 'Video', 'Lectures'],
  },
];

export const SOFTWARE_MAP: Record<string, CatalogItem> = Object.fromEntries(
  SOFTWARE_CATALOG.map((item) => [item.id, item]),
);
