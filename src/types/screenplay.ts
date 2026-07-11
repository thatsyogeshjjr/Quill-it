export type ElementType =
  | 'scene-heading'
  | 'action'
  | 'character'
  | 'dialogue'
  | 'parenthetical'
  | 'transition'
  | 'centered';

export interface ScriptLine {
  id: string;
  type: ElementType;
  content: string;
  sceneNumber?: number;
  tags?: string[];
}

export interface TitlePageData {
  title: string;
  writtenBy: string;
  basedOn: string;
  draftDate: string;
  contactInfo: string;
  productionCompany: string;
}

export interface ScreenplayDocument {
  titlePage: TitlePageData;
  lines: ScriptLine[];
  metadata?: ProjectMetadata;
  worldbuilding?: WorldbuildingData;
  planning?: PlanningData;
  research?: ResearchData;
  collaboration?: CollaborationPreparation;
  versions?: ProjectSnapshot[];
}

export interface ProjectMetadata {
  id: string;
  name: string;
  template: StoryTemplate;
  createdAt: string;
  updatedAt: string;
  archived?: boolean;
  color?: string;
}

export type StoryTemplate = 'blank' | 'three-act' | 'hero-journey' | 'save-the-cat';

export interface CharacterProfile {
  id: string;
  name: string;
  aliases: string[];
  biography: string;
  goals: string;
  personality: string;
  relationships: string;
  imageUrl?: string;
  notes: string;
  linkedSceneIds: string[];
}

export interface LocationProfile {
  id: string;
  name: string;
  description: string;
  photos: string[];
  timeline: string;
  linkedSceneIds: string[];
}

export interface ObjectProfile {
  id: string;
  name: string;
  category: 'prop' | 'weapon' | 'vehicle' | 'artifact' | 'other';
  storyRelevance: string;
  notes: string;
  linkedSceneIds: string[];
}

export interface LoreEntry {
  id: string;
  title: string;
  kind: 'timeline' | 'event' | 'rule' | 'note';
  body: string;
  linkedSceneIds: string[];
}

export interface WorldbuildingData {
  characters: CharacterProfile[];
  locations: LocationProfile[];
  objects: ObjectProfile[];
  lore: LoreEntry[];
}

export interface Beat {
  id: string;
  title: string;
  description: string;
  act: 'Act I' | 'Act II' | 'Act III' | 'Other';
  template: StoryTemplate;
  linkedSceneIds: string[];
  color?: string;
}

export interface SceneCard {
  id: string;
  sceneLineId?: string;
  title: string;
  summary: string;
  label: string;
  plotThreads: string[];
  characterArcs: string[];
  order: number;
}

export interface PlanningData {
  beats: Beat[];
  outline: string;
  sceneCards: SceneCard[];
  plotThreads: string[];
  characterArcs: string[];
}

export interface ResearchItem {
  id: string;
  title: string;
  type: 'markdown' | 'image' | 'pdf' | 'link' | 'moodboard' | 'reference';
  content: string;
  url?: string;
  linkedSceneIds: string[];
  createdAt: string;
}

export interface ResearchData {
  items: ResearchItem[];
}

export interface CollaborationPreparation {
  comments: CollaborationComment[];
  suggestions: CollaborationSuggestion[];
  presence: PresenceIndicator[];
  conflictStrategy: 'last-write-wins' | 'manual-resolution' | 'crdt-ready';
}

export interface CollaborationComment {
  id: string;
  lineId?: string;
  body: string;
  author: string;
  createdAt: string;
  resolved: boolean;
}

export interface CollaborationSuggestion {
  id: string;
  lineId?: string;
  original: string;
  suggested: string;
  author: string;
  createdAt: string;
  status: 'open' | 'accepted' | 'rejected';
}

export interface PresenceIndicator {
  userId: string;
  displayName: string;
  color: string;
  lineId?: string;
  lastSeen: string;
}

export interface ProjectSnapshot {
  id: string;
  label: string;
  createdAt: string;
  lineCount: number;
  wordCount: number;
  document: ScreenplayDocument;
}

export const ELEMENT_ORDER: ElementType[] = [
  'scene-heading',
  'action',
  'character',
  'dialogue',
  'parenthetical',
  'transition',
];

export const ELEMENT_LABELS: Record<ElementType, string> = {
  'scene-heading': 'Scene Heading',
  'action': 'Action',
  'character': 'Character',
  'dialogue': 'Dialogue',
  'parenthetical': 'Parenthetical',
  'transition': 'Transition',
  'centered': 'Centered',
};

export function createLine(type: ElementType = 'action', content = ''): ScriptLine {
  return { id: crypto.randomUUID(), type, content };
}

export function createId(prefix = 'id'): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

export function getNextElement(current: ElementType): ElementType {
  switch (current) {
    case 'scene-heading': return 'action';
    case 'action': return 'action';
    case 'character': return 'dialogue';
    case 'dialogue': return 'action';
    case 'parenthetical': return 'dialogue';
    case 'transition': return 'scene-heading';
    case 'centered': return 'action';
    default: return 'action';
  }
}

export function cycleElementForward(current: ElementType): ElementType {
  const idx = ELEMENT_ORDER.indexOf(current);
  return ELEMENT_ORDER[(idx + 1) % ELEMENT_ORDER.length];
}

export function cycleElementBackward(current: ElementType): ElementType {
  const idx = ELEMENT_ORDER.indexOf(current);
  return ELEMENT_ORDER[(idx - 1 + ELEMENT_ORDER.length) % ELEMENT_ORDER.length];
}

export function detectElementType(text: string, currentType: ElementType): ElementType | null {
  const trimmed = text.trim();
  if (/^(INT\.|EXT\.|INT\.\/EXT\.|I\/E\.)/.test(trimmed.toUpperCase())) {
    return 'scene-heading';
  }
  if (trimmed === trimmed.toUpperCase() && trimmed.length > 1 && /^[A-Z\s\-'.]+$/.test(trimmed) && currentType === 'action') {
    return 'character';
  }
  if (/^(FADE OUT\.|CUT TO:|SMASH CUT:|DISSOLVE TO:)$/i.test(trimmed)) {
    return 'transition';
  }
  return null;
}

export function createDefaultDocument(): ScreenplayDocument {
  const now = new Date().toISOString();
  return {
    metadata: {
      id: createId('project'),
      name: 'Untitled Screenplay',
      template: 'blank',
      createdAt: now,
      updatedAt: now,
      color: '#d9962f',
    },
    titlePage: {
      title: 'UNTITLED SCREENPLAY',
      writtenBy: '',
      basedOn: '',
      draftDate: new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }),
      contactInfo: '',
      productionCompany: '',
    },
    lines: [createLine('scene-heading', '')],
    worldbuilding: {
      characters: [],
      locations: [],
      objects: [],
      lore: [],
    },
    planning: {
      beats: [],
      outline: '',
      sceneCards: [],
      plotThreads: [],
      characterArcs: [],
    },
    research: {
      items: [],
    },
    collaboration: {
      comments: [],
      suggestions: [],
      presence: [],
      conflictStrategy: 'crdt-ready',
    },
    versions: [],
  };
}

export function hydrateDocument(doc: ScreenplayDocument): ScreenplayDocument {
  const fresh = createDefaultDocument();
  return {
    ...fresh,
    ...doc,
    metadata: { ...fresh.metadata!, ...doc.metadata },
    titlePage: { ...fresh.titlePage, ...doc.titlePage },
    worldbuilding: { ...fresh.worldbuilding!, ...doc.worldbuilding },
    planning: { ...fresh.planning!, ...doc.planning },
    research: { ...fresh.research!, ...doc.research },
    collaboration: { ...fresh.collaboration!, ...doc.collaboration },
    versions: doc.versions || [],
  };
}
