import { ScreenplayDocument } from '@/types/screenplay';

export type WorkspaceView =
  | 'write'
  | 'plan'
  | 'world'
  | 'analysis'
  | 'research'
  | 'projects'
  | 'export'
  | 'search';

export type EntityKind = 'character' | 'location' | 'object' | 'lore';

export interface LinkedScene {
  sceneId: string;
  note?: string;
}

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
  linkedScenes: LinkedScene[];
}

export interface LocationProfile {
  id: string;
  name: string;
  description: string;
  photoUrl?: string;
  timeline: string;
  linkedScenes: LinkedScene[];
}

export interface ObjectProfile {
  id: string;
  name: string;
  category: 'Prop' | 'Weapon' | 'Vehicle' | 'Artifact';
  description: string;
  storyRelevance: string;
  linkedScenes: LinkedScene[];
}

export interface LoreEntry {
  id: string;
  title: string;
  entryType: 'Timeline' | 'Event' | 'Rule' | 'Note';
  body: string;
  linkedScenes: LinkedScene[];
}

export interface Beat {
  id: string;
  title: string;
  description: string;
  act: 'Act I' | 'Act II' | 'Act III';
  template: 'Custom' | 'Three-Act' | "Hero's Journey" | 'Save the Cat';
  color: string;
  sceneId?: string;
}

export interface SceneCard {
  id: string;
  sceneId?: string;
  title: string;
  summary: string;
  label: string;
  plotThread?: string;
  characterArc?: string;
}

export interface ResearchItem {
  id: string;
  title: string;
  type: 'Markdown' | 'Image' | 'PDF' | 'Link' | 'Moodboard' | 'Reference';
  body: string;
  url?: string;
  linkedScenes: LinkedScene[];
}

export interface VersionSnapshot {
  id: string;
  name: string;
  createdAt: string;
  description: string;
  document: ScreenplayDocument;
}

export interface CollaborationDraft {
  commentsEnabled: boolean;
  suggestionsEnabled: boolean;
  presenceEnabled: boolean;
  conflictStrategy: 'last-write-wins' | 'manual-review' | 'operation-log';
}

export interface WritingProject {
  id: string;
  name: string;
  status: 'Active' | 'Archived' | 'Template';
  updatedAt: string;
  document: ScreenplayDocument;
  characters: CharacterProfile[];
  locations: LocationProfile[];
  objects: ObjectProfile[];
  lore: LoreEntry[];
  beats: Beat[];
  sceneCards: SceneCard[];
  research: ResearchItem[];
  snapshots: VersionSnapshot[];
  collaboration: CollaborationDraft;
}

export interface SearchResult {
  id: string;
  scope: 'Dialogue' | 'Character' | 'Scene Heading' | 'Note' | 'Location';
  title: string;
  excerpt: string;
  lineId?: string;
  entityId?: string;
}
