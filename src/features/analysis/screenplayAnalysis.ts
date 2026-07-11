import { ScreenplayDocument, ScriptLine } from '@/types/screenplay';

export interface SceneAnalysis {
  id: string;
  number: number;
  heading: string;
  lineIndex: number;
  actionLines: number;
  dialogueLines: number;
  wordCount: number;
  estimatedMinutes: number;
  characters: string[];
  location: string;
}

export interface CharacterAnalysis {
  name: string;
  aliases: string[];
  dialogueLines: number;
  dialogueWords: number;
  appearances: number;
  firstScene?: string;
  speakingTimeMinutes: number;
  duplicateCandidates: string[];
}

export interface ScreenplayAnalytics {
  totalLines: number;
  totalWords: number;
  totalPages: number;
  readingTimeMinutes: number;
  runtimeMinutes: number;
  dialogueRatio: number;
  actionRatio: number;
  averageSceneLength: number;
  scenes: SceneAnalysis[];
  longestScenes: SceneAnalysis[];
  characters: CharacterAnalysis[];
  locations: { name: string; count: number }[];
  wordFrequency: { word: string; count: number }[];
  interactions: { source: string; target: string; count: number }[];
  dialogueConsistencyWarnings: string[];
}

export interface SearchResult {
  id: string;
  area: 'Script' | 'Character' | 'Location' | 'Research' | 'Lore' | 'Planning';
  title: string;
  excerpt: string;
  lineId?: string;
}

const STOP_WORDS = new Set([
  'the', 'and', 'a', 'to', 'of', 'in', 'is', 'it', 'that', 'for', 'on', 'with', 'as', 'at', 'this',
  'be', 'are', 'you', 'i', 'he', 'she', 'we', 'they', 'his', 'her', 'their', 'from', 'but', 'or',
]);

function wordsFrom(text: string): string[] {
  return text.toLowerCase().match(/[a-z0-9']+/g) || [];
}

function normalizeName(name: string): string {
  return name.replace(/\(.*?\)/g, '').replace(/[^a-z0-9\s']/gi, '').trim().toUpperCase();
}

function sceneLocation(heading: string): string {
  return heading
    .replace(/^(INT\.|EXT\.|INT\.\/EXT\.|I\/E\.)\s*/i, '')
    .split(/\s-\s|\s--\s/)[0]
    .trim()
    .toUpperCase() || 'UNKNOWN';
}

function levenshtein(a: string, b: string): number {
  const matrix = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  return matrix[a.length][b.length];
}

export function analyzeScreenplay(doc: ScreenplayDocument): ScreenplayAnalytics {
  const lines = doc.lines;
  const scenes: SceneAnalysis[] = [];
  const characterStats = new Map<string, CharacterAnalysis>();
  const locations = new Map<string, number>();
  const interactions = new Map<string, number>();
  const wordFrequency = new Map<string, number>();
  const warnings: string[] = [];
  let currentScene: SceneAnalysis | null = null;
  let currentCharacter: string | null = null;
  let actionWords = 0;
  let dialogueWords = 0;

  const profileAliases = new Map<string, string[]>();
  doc.worldbuilding?.characters.forEach((character) => {
    profileAliases.set(normalizeName(character.name), character.aliases.map(normalizeName));
  });

  lines.forEach((line, index) => {
    const lineWords = wordsFrom(line.content);
    lineWords.forEach((word) => {
      if (word.length > 2 && !STOP_WORDS.has(word)) {
        wordFrequency.set(word, (wordFrequency.get(word) || 0) + 1);
      }
    });

    if (line.type === 'scene-heading') {
      currentScene = {
        id: line.id,
        number: scenes.length + 1,
        heading: line.content || `Scene ${scenes.length + 1}`,
        lineIndex: index,
        actionLines: 0,
        dialogueLines: 0,
        wordCount: lineWords.length,
        estimatedMinutes: 0.25,
        characters: [],
        location: sceneLocation(line.content),
      };
      scenes.push(currentScene);
      locations.set(currentScene.location, (locations.get(currentScene.location) || 0) + 1);
      currentCharacter = null;
      return;
    }

    if (!currentScene) {
      currentScene = {
        id: 'opening',
        number: 1,
        heading: 'Opening',
        lineIndex: 0,
        actionLines: 0,
        dialogueLines: 0,
        wordCount: 0,
        estimatedMinutes: 0,
        characters: [],
        location: 'UNKNOWN',
      };
      scenes.push(currentScene);
    }

    currentScene.wordCount += lineWords.length;

    if (line.type === 'character') {
      currentCharacter = normalizeName(line.content);
      if (!currentCharacter) return;
      const stat = characterStats.get(currentCharacter) || {
        name: currentCharacter,
        aliases: profileAliases.get(currentCharacter) || [],
        dialogueLines: 0,
        dialogueWords: 0,
        appearances: 0,
        firstScene: currentScene.heading,
        speakingTimeMinutes: 0,
        duplicateCandidates: [],
      };
      stat.appearances += 1;
      characterStats.set(currentCharacter, stat);
      if (!currentScene.characters.includes(currentCharacter)) currentScene.characters.push(currentCharacter);
      return;
    }

    if (line.type === 'dialogue') {
      currentScene.dialogueLines += 1;
      dialogueWords += lineWords.length;
      if (currentCharacter) {
        const stat = characterStats.get(currentCharacter);
        if (stat) {
          stat.dialogueLines += 1;
          stat.dialogueWords += lineWords.length;
        }
      } else if (line.content.trim()) {
        warnings.push(`Dialogue without a character near line ${index + 1}.`);
      }
      return;
    }

    if (line.type === 'action') {
      currentScene.actionLines += 1;
      actionWords += lineWords.length;
      currentCharacter = null;
    }
  });

  scenes.forEach((scene) => {
    scene.estimatedMinutes = Math.max(0.25, Number((scene.wordCount / 180).toFixed(1)));
    for (let i = 0; i < scene.characters.length; i++) {
      for (let j = i + 1; j < scene.characters.length; j++) {
        const key = [scene.characters[i], scene.characters[j]].sort().join('::');
        interactions.set(key, (interactions.get(key) || 0) + 1);
      }
    }
  });

  const characters = Array.from(characterStats.values())
    .map((character) => ({
      ...character,
      speakingTimeMinutes: Number((character.dialogueWords / 150).toFixed(1)),
    }))
    .sort((a, b) => b.dialogueWords - a.dialogueWords);

  characters.forEach((character) => {
    character.duplicateCandidates = characters
      .filter((other) => other.name !== character.name && levenshtein(character.name, other.name) <= 2)
      .map((other) => other.name);
  });

  const totalWords = actionWords + dialogueWords + lines
    .filter((line) => !['action', 'dialogue'].includes(line.type))
    .reduce((sum, line) => sum + wordsFrom(line.content).length, 0);

  return {
    totalLines: lines.length,
    totalWords,
    totalPages: Math.max(1, Math.ceil(lines.length / 55)),
    readingTimeMinutes: Math.max(1, Math.ceil(totalWords / 230)),
    runtimeMinutes: Math.max(1, Math.ceil(totalWords / 180)),
    dialogueRatio: totalWords ? Math.round((dialogueWords / totalWords) * 100) : 0,
    actionRatio: totalWords ? Math.round((actionWords / totalWords) * 100) : 0,
    averageSceneLength: scenes.length ? Number((lines.length / scenes.length).toFixed(1)) : lines.length,
    scenes,
    longestScenes: [...scenes].sort((a, b) => b.wordCount - a.wordCount).slice(0, 5),
    characters,
    locations: Array.from(locations.entries()).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    wordFrequency: Array.from(wordFrequency.entries()).map(([word, count]) => ({ word, count })).sort((a, b) => b.count - a.count).slice(0, 20),
    interactions: Array.from(interactions.entries()).map(([key, count]) => {
      const [source, target] = key.split('::');
      return { source, target, count };
    }).sort((a, b) => b.count - a.count),
    dialogueConsistencyWarnings: warnings,
  };
}

export function globalSearch(doc: ScreenplayDocument, query: string): SearchResult[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  const results: SearchResult[] = [];
  const matches = (value = '') => value.toLowerCase().includes(needle);

  doc.lines.forEach((line: ScriptLine, index) => {
    if (matches(line.content)) {
      results.push({
        id: `script-${line.id}`,
        area: 'Script',
        title: `${line.type.replace('-', ' ')} ${index + 1}`,
        excerpt: line.content,
        lineId: line.id,
      });
    }
  });

  doc.worldbuilding?.characters.forEach((character) => {
    if ([character.name, character.biography, character.goals, character.personality, character.notes, ...character.aliases].some(matches)) {
      results.push({ id: `character-${character.id}`, area: 'Character', title: character.name, excerpt: character.biography || character.notes || character.goals });
    }
  });

  doc.worldbuilding?.locations.forEach((location) => {
    if ([location.name, location.description, location.timeline].some(matches)) {
      results.push({ id: `location-${location.id}`, area: 'Location', title: location.name, excerpt: location.description || location.timeline });
    }
  });

  doc.worldbuilding?.lore.forEach((lore) => {
    if ([lore.title, lore.body].some(matches)) {
      results.push({ id: `lore-${lore.id}`, area: 'Lore', title: lore.title, excerpt: lore.body });
    }
  });

  doc.planning?.beats.forEach((beat) => {
    if ([beat.title, beat.description, beat.act].some(matches)) {
      results.push({ id: `beat-${beat.id}`, area: 'Planning', title: beat.title, excerpt: beat.description });
    }
  });

  doc.research?.items.forEach((item) => {
    if ([item.title, item.content, item.url].some(matches)) {
      results.push({ id: `research-${item.id}`, area: 'Research', title: item.title, excerpt: item.content || item.url || '' });
    }
  });

  return results.slice(0, 50);
}
