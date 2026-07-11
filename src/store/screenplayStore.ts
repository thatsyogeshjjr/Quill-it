import { create } from 'zustand';
import {
  ScreenplayDocument,
  ScriptLine,
  ElementType,
  TitlePageData,
  WorldbuildingData,
  PlanningData,
  ResearchData,
  CollaborationPreparation,
  StoryTemplate,
  ProjectSnapshot,
  createLine,
  createDefaultDocument,
  hydrateDocument,
} from '@/types/screenplay';

interface HistoryEntry {
  lines: ScriptLine[];
}

export type WorkspaceView =
  | 'write'
  | 'plan'
  | 'world'
  | 'analysis'
  | 'research'
  | 'projects'
  | 'export'
  | 'collaboration';

export type EditorLayoutMode = 'editor' | 'split' | 'preview';

interface StoredProjectSummary {
  id: string;
  name: string;
  updatedAt: string;
  archived?: boolean;
  template?: StoryTemplate;
}

interface ScreenplayState {
  document: ScreenplayDocument;
  projects: StoredProjectSummary[];
  activeLineId: string | null;
  selectedLineIds: Set<string>;
  selectionAnchorId: string | null;
  isDarkMode: boolean;
  showRuler: boolean;
  showTitlePage: boolean;
  zoom: number;
  history: HistoryEntry[];
  historyIndex: number;
  fileName: string;
  workspaceView: WorkspaceView;
  editorLayoutMode: EditorLayoutMode;
  typewriterMode: boolean;
  focusMode: boolean;
  fullscreenMode: boolean;
  navigationOpen: boolean;
  searchQuery: string;

  setActiveLine: (id: string | null) => void;
  updateLine: (id: string, content: string) => void;
  setLineType: (id: string, type: ElementType) => void;
  insertLineAfter: (afterId: string, type: ElementType) => string;
  deleteLine: (id: string) => string | null;
  deleteSelectedLines: () => void;
  selectLine: (id: string, extend?: boolean) => void;
  selectRange: (fromId: string, toId: string) => void;
  clearSelection: () => void;
  toggleDarkMode: () => void;
  toggleRuler: () => void;
  toggleTitlePage: () => void;
  setZoom: (zoom: number) => void;
  setWorkspaceView: (view: WorkspaceView) => void;
  setEditorLayoutMode: (mode: EditorLayoutMode) => void;
  toggleTypewriterMode: () => void;
  toggleFocusMode: () => void;
  toggleFullscreenMode: () => void;
  toggleNavigation: () => void;
  setSearchQuery: (query: string) => void;
  replaceInDocument: (query: string, replacement: string) => number;
  updateTitlePage: (data: Partial<TitlePageData>) => void;
  updateWorldbuilding: (data: Partial<WorldbuildingData>) => void;
  updatePlanning: (data: Partial<PlanningData>) => void;
  updateResearch: (data: Partial<ResearchData>) => void;
  updateCollaboration: (data: Partial<CollaborationPreparation>) => void;
  renumberScenes: () => void;
  undo: () => void;
  redo: () => void;
  pushHistory: () => void;
  newDocument: (template?: StoryTemplate) => void;
  loadDocument: (doc: ScreenplayDocument) => void;
  setFileName: (name: string) => void;
  saveCurrentProject: () => void;
  openProject: (id: string) => void;
  duplicateProject: () => void;
  archiveProject: (id: string) => void;
  createSnapshot: (label?: string) => void;
  restoreSnapshot: (id: string) => void;

  wordCount: () => number;
  pageCount: () => number;
  characterList: () => string[];
  sceneList: () => { id: string; content: string; index: number; number: number }[];
}

const STORAGE_KEY = 'scriptquill-current';
const PROJECT_PREFIX = 'scriptquill-project-';
const PROJECT_INDEX_KEY = 'scriptquill-project-index';
const MAX_HISTORY = 100;

function safeGet<T>(key: string, fallback: T): T {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : fallback;
  } catch {
    return fallback;
  }
}

function safeSet(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    return undefined;
  }
}

function projectKey(id: string) {
  return `${PROJECT_PREFIX}${id}`;
}

function withUpdatedAt(doc: ScreenplayDocument): ScreenplayDocument {
  return {
    ...doc,
    metadata: {
      ...doc.metadata!,
      updatedAt: new Date().toISOString(),
    },
  };
}

function loadFromStorage(): ScreenplayDocument | null {
  return safeGet<ScreenplayDocument | null>(STORAGE_KEY, null);
}

function projectSummary(doc: ScreenplayDocument): StoredProjectSummary {
  return {
    id: doc.metadata!.id,
    name: doc.metadata!.name || doc.titlePage.title || 'Untitled Screenplay',
    updatedAt: doc.metadata!.updatedAt,
    archived: doc.metadata!.archived,
    template: doc.metadata!.template,
  };
}

function saveProjectIndex(projects: StoredProjectSummary[]) {
  safeSet(PROJECT_INDEX_KEY, projects);
}

function saveToStorage(doc: ScreenplayDocument, projects?: StoredProjectSummary[]) {
  const hydrated = hydrateDocument(withUpdatedAt(doc));
  safeSet(STORAGE_KEY, hydrated);
  safeSet(projectKey(hydrated.metadata!.id), hydrated);
  if (projects) saveProjectIndex(projects);
}

function mergeProjectSummary(projects: StoredProjectSummary[], doc: ScreenplayDocument) {
  const summary = projectSummary(doc);
  const next = [summary, ...projects.filter((project) => project.id !== summary.id)];
  saveProjectIndex(next);
  return next;
}

function createTemplateDocument(template: StoryTemplate = 'blank'): ScreenplayDocument {
  const doc = createDefaultDocument();
  doc.metadata = { ...doc.metadata!, template };
  if (template !== 'blank') {
    const beats = template === 'three-act'
      ? ['Opening Image', 'Inciting Incident', 'Midpoint', 'Crisis', 'Climax', 'Resolution']
      : template === 'hero-journey'
        ? ['Ordinary World', 'Call to Adventure', 'Mentor', 'Ordeal', 'Return']
        : ['Opening Image', 'Theme Stated', 'Catalyst', 'Fun and Games', 'All Is Lost', 'Finale'];
    doc.planning = {
      ...doc.planning!,
      beats: beats.map((title, index) => ({
        id: crypto.randomUUID(),
        title,
        description: '',
        act: index < 2 ? 'Act I' : index < beats.length - 2 ? 'Act II' : 'Act III',
        template,
        linkedSceneIds: [],
      })),
    };
  }
  return doc;
}

const initialDoc = hydrateDocument(loadFromStorage() || createDefaultDocument());
const initialProjects = safeGet<StoredProjectSummary[]>(PROJECT_INDEX_KEY, [projectSummary(initialDoc)]);

export const useScreenplayStore = create<ScreenplayState>((set, get) => ({
  document: initialDoc,
  projects: initialProjects,
  activeLineId: initialDoc.lines[0]?.id || null,
  selectedLineIds: new Set<string>(),
  selectionAnchorId: null,
  isDarkMode: true,
  showRuler: false,
  showTitlePage: false,
  zoom: 100,
  history: [{ lines: structuredClone(initialDoc.lines) }],
  historyIndex: 0,
  fileName: initialDoc.metadata?.name || 'Untitled',
  workspaceView: 'write',
  editorLayoutMode: 'editor',
  typewriterMode: false,
  focusMode: false,
  fullscreenMode: false,
  navigationOpen: true,
  searchQuery: '',

  setActiveLine: (id) => set({ activeLineId: id, selectedLineIds: new Set<string>(), selectionAnchorId: id }),

  updateLine: (id, content) => {
    const state = get();
    const lines = state.document.lines.map((line) => line.id === id ? { ...line, content } : line);
    const doc = withUpdatedAt({ ...state.document, lines });
    const projects = mergeProjectSummary(state.projects, doc);
    saveToStorage(doc, projects);
    set({ document: doc, projects });
  },

  setLineType: (id, type) => {
    const state = get();
    state.pushHistory();
    const lines = state.document.lines.map((line) => line.id === id ? { ...line, type } : line);
    const doc = withUpdatedAt({ ...state.document, lines });
    const projects = mergeProjectSummary(state.projects, doc);
    saveToStorage(doc, projects);
    set({ document: doc, projects });
  },

  insertLineAfter: (afterId, type) => {
    const state = get();
    state.pushHistory();
    const newLine = createLine(type);
    const idx = state.document.lines.findIndex((line) => line.id === afterId);
    const lines = [...state.document.lines];
    lines.splice(idx + 1, 0, newLine);
    const doc = withUpdatedAt({ ...state.document, lines });
    const projects = mergeProjectSummary(state.projects, doc);
    saveToStorage(doc, projects);
    set({ document: doc, activeLineId: newLine.id, projects });
    return newLine.id;
  },

  deleteLine: (id) => {
    const state = get();
    if (state.document.lines.length <= 1) return null;
    state.pushHistory();
    const idx = state.document.lines.findIndex((line) => line.id === id);
    const lines = state.document.lines.filter((line) => line.id !== id);
    const doc = withUpdatedAt({ ...state.document, lines });
    const projects = mergeProjectSummary(state.projects, doc);
    saveToStorage(doc, projects);
    const newActive = lines[Math.max(0, idx - 1)]?.id || null;
    set({ document: doc, activeLineId: newActive, projects });
    return newActive;
  },

  deleteSelectedLines: () => {
    const state = get();
    const selected = state.selectedLineIds;
    if (selected.size === 0) return;
    state.pushHistory();
    const lines = state.document.lines.filter((line) => !selected.has(line.id));
    if (lines.length === 0) lines.push(createLine('action'));
    const doc = withUpdatedAt({ ...state.document, lines });
    const projects = mergeProjectSummary(state.projects, doc);
    saveToStorage(doc, projects);
    const firstSelectedIdx = state.document.lines.findIndex((line) => selected.has(line.id));
    const newActive = lines[Math.max(0, Math.min(firstSelectedIdx, lines.length - 1))]?.id || null;
    set({ document: doc, activeLineId: newActive, selectedLineIds: new Set<string>(), projects });
  },

  selectLine: (id, extend) => {
    const state = get();
    if (extend && state.selectionAnchorId) {
      const lines = state.document.lines;
      const anchorIdx = lines.findIndex((line) => line.id === state.selectionAnchorId);
      const targetIdx = lines.findIndex((line) => line.id === id);
      const start = Math.min(anchorIdx, targetIdx);
      const end = Math.max(anchorIdx, targetIdx);
      const newSelection = new Set<string>();
      for (let i = start; i <= end; i++) newSelection.add(lines[i].id);
      set({ selectedLineIds: newSelection, activeLineId: id });
    } else {
      set({ selectedLineIds: new Set([id]), selectionAnchorId: id, activeLineId: id });
    }
  },

  selectRange: (fromId, toId) => {
    const lines = get().document.lines;
    const fromIdx = lines.findIndex((line) => line.id === fromId);
    const toIdx = lines.findIndex((line) => line.id === toId);
    const start = Math.min(fromIdx, toIdx);
    const end = Math.max(fromIdx, toIdx);
    const newSelection = new Set<string>();
    for (let i = start; i <= end; i++) newSelection.add(lines[i].id);
    set({ selectedLineIds: newSelection, activeLineId: toId });
  },

  clearSelection: () => set({ selectedLineIds: new Set<string>() }),

  toggleDarkMode: () => {
    const isDark = !get().isDarkMode;
    document.documentElement.classList.toggle('dark', isDark);
    set({ isDarkMode: isDark });
  },
  toggleRuler: () => set((state) => ({ showRuler: !state.showRuler })),
  toggleTitlePage: () => set((state) => ({ showTitlePage: !state.showTitlePage })),
  setZoom: (zoom) => set({ zoom: Math.max(50, Math.min(200, zoom)) }),
  setWorkspaceView: (workspaceView) => set({ workspaceView }),
  setEditorLayoutMode: (editorLayoutMode) => set({ editorLayoutMode }),
  toggleTypewriterMode: () => set((state) => ({ typewriterMode: !state.typewriterMode })),
  toggleFocusMode: () => set((state) => ({ focusMode: !state.focusMode })),
  toggleFullscreenMode: () => set((state) => ({ fullscreenMode: !state.fullscreenMode })),
  toggleNavigation: () => set((state) => ({ navigationOpen: !state.navigationOpen })),
  setSearchQuery: (searchQuery) => set({ searchQuery }),

  replaceInDocument: (query, replacement) => {
    if (!query) return 0;
    const state = get();
    let count = 0;
    const matcher = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const lines = state.document.lines.map((line) => {
      const matches = line.content.match(matcher);
      if (!matches) return line;
      count += matches.length;
      return { ...line, content: line.content.replace(matcher, replacement) };
    });
    if (!count) return 0;
    state.pushHistory();
    const doc = withUpdatedAt({ ...state.document, lines });
    const projects = mergeProjectSummary(state.projects, doc);
    saveToStorage(doc, projects);
    set({ document: doc, projects });
    return count;
  },

  updateTitlePage: (data) => {
    const state = get();
    const doc = withUpdatedAt({ ...state.document, titlePage: { ...state.document.titlePage, ...data } });
    const projects = mergeProjectSummary(state.projects, doc);
    saveToStorage(doc, projects);
    set({ document: doc, projects });
  },

  updateWorldbuilding: (data) => {
    const state = get();
    const doc = withUpdatedAt({ ...state.document, worldbuilding: { ...state.document.worldbuilding!, ...data } });
    const projects = mergeProjectSummary(state.projects, doc);
    saveToStorage(doc, projects);
    set({ document: doc, projects });
  },

  updatePlanning: (data) => {
    const state = get();
    const doc = withUpdatedAt({ ...state.document, planning: { ...state.document.planning!, ...data } });
    const projects = mergeProjectSummary(state.projects, doc);
    saveToStorage(doc, projects);
    set({ document: doc, projects });
  },

  updateResearch: (data) => {
    const state = get();
    const doc = withUpdatedAt({ ...state.document, research: { ...state.document.research!, ...data } });
    const projects = mergeProjectSummary(state.projects, doc);
    saveToStorage(doc, projects);
    set({ document: doc, projects });
  },

  updateCollaboration: (data) => {
    const state = get();
    const doc = withUpdatedAt({ ...state.document, collaboration: { ...state.document.collaboration!, ...data } });
    const projects = mergeProjectSummary(state.projects, doc);
    saveToStorage(doc, projects);
    set({ document: doc, projects });
  },

  renumberScenes: () => {
    const state = get();
    let sceneNumber = 0;
    const lines = state.document.lines.map((line) => line.type === 'scene-heading'
      ? { ...line, sceneNumber: ++sceneNumber }
      : line);
    const doc = withUpdatedAt({ ...state.document, lines });
    const projects = mergeProjectSummary(state.projects, doc);
    saveToStorage(doc, projects);
    set({ document: doc, projects });
  },

  pushHistory: () => {
    const state = get();
    const entry: HistoryEntry = { lines: structuredClone(state.document.lines) };
    const history = state.history.slice(0, state.historyIndex + 1);
    history.push(entry);
    if (history.length > MAX_HISTORY) history.shift();
    set({ history, historyIndex: history.length - 1 });
  },

  undo: () => {
    const state = get();
    if (state.historyIndex <= 0) return;
    const newIdx = state.historyIndex - 1;
    const doc = withUpdatedAt({ ...state.document, lines: structuredClone(state.history[newIdx].lines) });
    const projects = mergeProjectSummary(state.projects, doc);
    saveToStorage(doc, projects);
    set({ document: doc, historyIndex: newIdx, projects });
  },

  redo: () => {
    const state = get();
    if (state.historyIndex >= state.history.length - 1) return;
    const newIdx = state.historyIndex + 1;
    const doc = withUpdatedAt({ ...state.document, lines: structuredClone(state.history[newIdx].lines) });
    const projects = mergeProjectSummary(state.projects, doc);
    saveToStorage(doc, projects);
    set({ document: doc, historyIndex: newIdx, projects });
  },

  newDocument: (template = 'blank') => {
    const doc = createTemplateDocument(template);
    const projects = mergeProjectSummary(get().projects, doc);
    saveToStorage(doc, projects);
    set({
      document: doc,
      projects,
      activeLineId: doc.lines[0]?.id || null,
      history: [{ lines: structuredClone(doc.lines) }],
      historyIndex: 0,
      fileName: doc.metadata?.name || 'Untitled',
      workspaceView: 'write',
    });
  },

  loadDocument: (incoming) => {
    const doc = hydrateDocument(incoming);
    const projects = mergeProjectSummary(get().projects, doc);
    saveToStorage(doc, projects);
    set({
      document: doc,
      projects,
      activeLineId: doc.lines[0]?.id || null,
      history: [{ lines: structuredClone(doc.lines) }],
      historyIndex: 0,
      fileName: doc.metadata?.name || doc.titlePage.title || 'Untitled',
    });
  },

  setFileName: (name) => {
    const state = get();
    const doc = withUpdatedAt({
      ...state.document,
      metadata: { ...state.document.metadata!, name },
    });
    const projects = mergeProjectSummary(state.projects, doc);
    saveToStorage(doc, projects);
    set({ fileName: name, document: doc, projects });
  },

  saveCurrentProject: () => {
    const state = get();
    const projects = mergeProjectSummary(state.projects, state.document);
    saveToStorage(state.document, projects);
    set({ projects });
  },

  openProject: (id) => {
    const doc = safeGet<ScreenplayDocument | null>(projectKey(id), null);
    if (!doc) return;
    get().loadDocument(doc);
  },

  duplicateProject: () => {
    const source = get().document;
    const doc = hydrateDocument(structuredClone(source));
    const now = new Date().toISOString();
    doc.metadata = {
      ...doc.metadata!,
      id: crypto.randomUUID(),
      name: `${doc.metadata?.name || doc.titlePage.title || 'Untitled'} Copy`,
      createdAt: now,
      updatedAt: now,
      archived: false,
    };
    doc.versions = [];
    const projects = mergeProjectSummary(get().projects, doc);
    saveToStorage(doc, projects);
    set({ document: doc, projects, fileName: doc.metadata.name });
  },

  archiveProject: (id) => {
    const state = get();
    const projects = state.projects.map((project) => project.id === id ? { ...project, archived: true } : project);
    const doc = id === state.document.metadata?.id
      ? { ...state.document, metadata: { ...state.document.metadata!, archived: true } }
      : safeGet<ScreenplayDocument | null>(projectKey(id), null);
    if (doc) saveToStorage(doc, projects);
    set({ projects, document: id === state.document.metadata?.id ? hydrateDocument(doc as ScreenplayDocument) : state.document });
  },

  createSnapshot: (label) => {
    const state = get();
    const snapshotDoc = structuredClone({ ...state.document, versions: [] });
    const snapshot: ProjectSnapshot = {
      id: crypto.randomUUID(),
      label: label || `Snapshot ${new Date().toLocaleString()}`,
      createdAt: new Date().toISOString(),
      lineCount: state.document.lines.length,
      wordCount: state.wordCount(),
      document: snapshotDoc,
    };
    const doc = withUpdatedAt({ ...state.document, versions: [snapshot, ...(state.document.versions || [])].slice(0, 25) });
    const projects = mergeProjectSummary(state.projects, doc);
    saveToStorage(doc, projects);
    set({ document: doc, projects });
  },

  restoreSnapshot: (id) => {
    const snapshot = get().document.versions?.find((entry) => entry.id === id);
    if (!snapshot) return;
    get().loadDocument({ ...snapshot.document, versions: get().document.versions });
  },

  wordCount: () => get().document.lines.reduce((acc, line) => acc + line.content.trim().split(/\s+/).filter(Boolean).length, 0),

  pageCount: () => Math.max(1, Math.ceil(get().document.lines.length / 55)),

  characterList: () => {
    const chars = new Set<string>();
    get().document.lines.forEach((line) => {
      if (line.type === 'character' && line.content.trim()) chars.add(line.content.trim().toUpperCase());
    });
    return Array.from(chars).sort();
  },

  sceneList: () => {
    let number = 0;
    return get().document.lines
      .map((line, index) => ({ id: line.id, content: line.content, index, number: line.type === 'scene-heading' ? ++number : number }))
      .filter((line) => get().document.lines.find((candidate) => candidate.id === line.id)?.type === 'scene-heading');
  },
}));
