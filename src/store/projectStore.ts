import { create } from 'zustand';
import { createDefaultDocument } from '@/types/screenplay';
import {
  Beat,
  CharacterProfile,
  LocationProfile,
  ResearchItem,
  SceneCard,
  VersionSnapshot,
  WorkspaceView,
  WritingProject,
} from '@/types/project';

const PROJECTS_KEY = 'scriptquill-projects-v2';
const ACTIVE_PROJECT_KEY = 'scriptquill-active-project-id';

function now() {
  return new Date().toISOString();
}

function id(prefix: string) {
  return `${prefix}-${crypto.randomUUID()}`;
}

function makeCharacter(name: string, biography = ''): CharacterProfile {
  return {
    id: id('character'),
    name,
    aliases: [],
    biography,
    goals: '',
    personality: '',
    relationships: '',
    notes: '',
    linkedScenes: [],
  };
}

function makeLocation(name: string, description = ''): LocationProfile {
  return {
    id: id('location'),
    name,
    description,
    timeline: '',
    linkedScenes: [],
  };
}

function defaultBeats(): Beat[] {
  return [
    { id: id('beat'), title: 'Opening Image', description: 'The first emotional promise of the story.', act: 'Act I', template: 'Save the Cat', color: 'bg-emerald-500', sceneId: undefined },
    { id: id('beat'), title: 'Inciting Incident', description: 'The event that makes the old world impossible.', act: 'Act I', template: 'Three-Act', color: 'bg-amber-500', sceneId: undefined },
    { id: id('beat'), title: 'Midpoint', description: 'A major reversal that changes the strategy.', act: 'Act II', template: 'Three-Act', color: 'bg-sky-500', sceneId: undefined },
    { id: id('beat'), title: 'Dark Night', description: 'The inner collapse before the final choice.', act: 'Act II', template: 'Save the Cat', color: 'bg-violet-500', sceneId: undefined },
    { id: id('beat'), title: 'Finale', description: 'The protagonist resolves the central dramatic question.', act: 'Act III', template: "Hero's Journey", color: 'bg-rose-500', sceneId: undefined },
  ];
}

function createProject(name = 'Untitled Screenplay'): WritingProject {
  const document = createDefaultDocument();
  document.titlePage.title = name.toUpperCase();

  return {
    id: id('project'),
    name,
    status: 'Active',
    updatedAt: now(),
    document,
    characters: [
      makeCharacter('PROTAGONIST', 'Central character profile. Link this directly to scenes as the draft grows.'),
      makeCharacter('ANTAGONIST', 'Opposing force, rival, or pressure system.'),
    ],
    locations: [
      makeLocation('PRIMARY LOCATION', 'Main setting or recurring world anchor.'),
    ],
    objects: [
      {
        id: id('object'),
        name: 'SIGNATURE PROP',
        category: 'Prop',
        description: 'A reusable story object.',
        storyRelevance: 'Tie this to character choice, plot reversals, or visual callbacks.',
        linkedScenes: [],
      },
    ],
    lore: [
      {
        id: id('lore'),
        title: 'World Rule',
        entryType: 'Rule',
        body: 'A reusable rule, event, or continuity note for this story world.',
        linkedScenes: [],
      },
    ],
    beats: defaultBeats(),
    sceneCards: [
      {
        id: id('scene-card'),
        title: 'Opening Scene',
        summary: 'Drag scene cards into story order as the outline develops.',
        label: 'Setup',
        plotThread: 'Main',
        characterArc: 'Need vs want',
      },
    ],
    research: [
      {
        id: id('research'),
        title: 'Research Notes',
        type: 'Markdown',
        body: 'Collect links, references, images, PDFs, and moodboard notes here. Everything can be linked back to scenes.',
        linkedScenes: [],
      },
    ],
    snapshots: [],
    collaboration: {
      commentsEnabled: true,
      suggestionsEnabled: true,
      presenceEnabled: false,
      conflictStrategy: 'operation-log',
    },
  };
}

function readProjects(): WritingProject[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    return [createProject('Untitled Screenplay')];
  }
  return [createProject('Untitled Screenplay')];
}

function writeProjects(projects: WritingProject[]) {
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects));
  } catch {
    return undefined;
  }
}

interface ProjectState {
  projects: WritingProject[];
  activeProjectId: string;
  activeView: WorkspaceView;
  editorMode: 'editor' | 'split' | 'preview';
  focusMode: boolean;
  typewriterMode: boolean;
  fullScreenMode: boolean;
  commandPaletteOpen: boolean;
  searchTerm: string;
  replaceTerm: string;
  setActiveView: (view: WorkspaceView) => void;
  setActiveProject: (id: string) => void;
  syncDocument: (document: WritingProject['document']) => void;
  createProject: (name?: string) => void;
  duplicateProject: (id: string) => void;
  archiveProject: (id: string) => void;
  createSnapshot: (name?: string) => void;
  restoreSnapshot: (snapshotId: string) => void;
  reorderSceneCards: (fromIndex: number, toIndex: number) => void;
  toggleFocusMode: () => void;
  toggleTypewriterMode: () => void;
  toggleFullScreenMode: () => void;
  setEditorMode: (mode: ProjectState['editorMode']) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setSearchTerm: (term: string) => void;
  setReplaceTerm: (term: string) => void;
}

const initialProjects = readProjects();
const savedActiveProjectId = localStorage.getItem(ACTIVE_PROJECT_KEY);
const initialActiveId = initialProjects.find((project) => project.id === savedActiveProjectId)?.id || initialProjects[0].id;

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: initialProjects,
  activeProjectId: initialActiveId,
  activeView: 'write',
  editorMode: 'editor',
  focusMode: false,
  typewriterMode: false,
  fullScreenMode: false,
  commandPaletteOpen: false,
  searchTerm: '',
  replaceTerm: '',

  setActiveView: (view) => set({ activeView: view }),

  setActiveProject: (activeProjectId) => {
    localStorage.setItem(ACTIVE_PROJECT_KEY, activeProjectId);
    set({ activeProjectId, activeView: 'write' });
  },

  syncDocument: (document) => {
    const projects = get().projects.map((project) =>
      project.id === get().activeProjectId
        ? { ...project, document, updatedAt: now() }
        : project,
    );
    writeProjects(projects);
    set({ projects });
  },

  createProject: (name = 'Untitled Screenplay') => {
    const project = createProject(name);
    const projects = [project, ...get().projects];
    writeProjects(projects);
    localStorage.setItem(ACTIVE_PROJECT_KEY, project.id);
    set({ projects, activeProjectId: project.id, activeView: 'write' });
  },

  duplicateProject: (projectId) => {
    const source = get().projects.find((project) => project.id === projectId);
    if (!source) return;
    const copy: WritingProject = {
      ...structuredClone(source),
      id: id('project'),
      name: `${source.name} Copy`,
      status: 'Active',
      updatedAt: now(),
    };
    const projects = [copy, ...get().projects];
    writeProjects(projects);
    set({ projects, activeProjectId: copy.id });
  },

  archiveProject: (projectId) => {
    const projects = get().projects.map((project) =>
      project.id === projectId ? { ...project, status: 'Archived' as const, updatedAt: now() } : project,
    );
    writeProjects(projects);
    set({ projects });
  },

  createSnapshot: (name = 'Manual snapshot') => {
    const projects = get().projects.map((project) => {
      if (project.id !== get().activeProjectId) return project;
      const snapshot: VersionSnapshot = {
        id: id('snapshot'),
        name,
        createdAt: now(),
        description: `${project.document.lines.length} screenplay blocks`,
        document: structuredClone(project.document),
      };
      return { ...project, snapshots: [snapshot, ...project.snapshots], updatedAt: now() };
    });
    writeProjects(projects);
    set({ projects });
  },

  restoreSnapshot: (snapshotId) => {
    const projects = get().projects.map((project) => {
      if (project.id !== get().activeProjectId) return project;
      const snapshot = project.snapshots.find((item) => item.id === snapshotId);
      return snapshot ? { ...project, document: structuredClone(snapshot.document), updatedAt: now() } : project;
    });
    writeProjects(projects);
    set({ projects });
  },

  reorderSceneCards: (fromIndex, toIndex) => {
    const projects = get().projects.map((project) => {
      if (project.id !== get().activeProjectId) return project;
      const sceneCards: SceneCard[] = [...project.sceneCards];
      const [moved] = sceneCards.splice(fromIndex, 1);
      sceneCards.splice(toIndex, 0, moved);
      return { ...project, sceneCards, updatedAt: now() };
    });
    writeProjects(projects);
    set({ projects });
  },

  toggleFocusMode: () => set((state) => ({ focusMode: !state.focusMode })),
  toggleTypewriterMode: () => set((state) => ({ typewriterMode: !state.typewriterMode })),
  toggleFullScreenMode: () => set((state) => ({ fullScreenMode: !state.fullScreenMode })),
  setEditorMode: (editorMode) => set({ editorMode }),
  setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
  setSearchTerm: (searchTerm) => set({ searchTerm }),
  setReplaceTerm: (replaceTerm) => set({ replaceTerm }),
}));

export function useActiveProject() {
  return useProjectStore((state) => state.projects.find((project) => project.id === state.activeProjectId) || state.projects[0]);
}
