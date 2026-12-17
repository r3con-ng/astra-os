export type AppCategory = 'education' | 'productivity' | 'system' | 'utilities';

export type AppId =
  | 'files'
  | 'terminal'
  | 'notes'
  | 'education'
  | 'planner'
  | 'browser'
  | 'software'
  | 'media'
  | 'settings'
  | 'assistant'
  | 'about';

export interface Size {
  width: number;
  height: number;
}

export interface Rect extends Size {
  x: number;
  y: number;
}

export type SnapPosition = 'left' | 'right' | 'maximized';

export interface AppPayload {
  path?: string;
  view?: string;
  noteId?: string;
  lessonId?: string;
  url?: string;
  nonce?: number;
}

export interface WindowInstance {
  id: string;
  appId: AppId;
  title: string;
  workspace: number;
  z: number;
  rect: Rect;
  restoreRect?: Rect;
  minimized: boolean;
  maximized: boolean;
  snap: SnapPosition | null;
  payload?: AppPayload;
  openedAt: number;
}

export interface AppProps {
  windowId: string;
  payload?: AppPayload;
}

export interface AppManifest {
  id: AppId;
  name: string;
  nameHi: string;
  category: AppCategory;
  description: string;
  descriptionHi: string;
  gradient: [string, string];
  defaultSize: Size;
  minSize: Size;
  singleInstance: boolean;
  pinnedByDefault: boolean;
  desktopShortcut: boolean;
  supportedExtensions: string[];
  capabilities: string[];
}

export type FileKind = 'folder' | 'file';

export interface VfsNode {
  id: string;
  parentId: string | null;
  name: string;
  kind: FileKind;
  mime: string;
  content: string;
  size: number;
  createdAt: number;
  updatedAt: number;
  trashedAt: number | null;
}

export interface ClipboardState {
  ids: string[];
  mode: 'copy' | 'cut';
}

export interface PlannerTask {
  id: string;
  title: string;
  subject: string;
  due: string;
  priority: 'low' | 'medium' | 'high';
  done: boolean;
  createdAt: number;
}

export interface Lesson {
  id: string;
  track: string;
  title: string;
  summary: string;
  minutes: number;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  content: string;
  quiz: QuizQuestion[];
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  time: number;
  read: boolean;
  appId?: AppId;
  tone?: 'info' | 'success' | 'warning';
}
