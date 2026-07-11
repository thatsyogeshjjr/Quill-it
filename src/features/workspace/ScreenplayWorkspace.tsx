import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Archive,
  BarChart3,
  BookOpen,
  Boxes,
  ChevronsUpDown,
  Command as CommandIcon,
  Download,
  Expand,
  FileText,
  Focus,
  History,
  LayoutDashboard,
  Library,
  Moon,
  PanelLeft,
  Plus,
  Replace,
  Save,
  Search,
  Settings2,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import ScreenplayEditor from '@/components/screenplay/ScreenplayEditor';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { exportFountain } from '@/utils/fountain';
import { exportToPdf } from '@/utils/pdfExport';
import { analyzeScreenplay, globalSearch } from '@/features/analysis/screenplayAnalysis';
import { useScreenplayStore, WorkspaceView } from '@/store/screenplayStore';
import { Beat, CharacterProfile, LocationProfile, ResearchItem, createId } from '@/types/screenplay';

const navItems: { id: WorkspaceView; label: string; icon: React.ElementType }[] = [
  { id: 'write', label: 'Write', icon: FileText },
  { id: 'plan', label: 'Plan', icon: LayoutDashboard },
  { id: 'world', label: 'World', icon: Library },
  { id: 'analysis', label: 'Analyze', icon: BarChart3 },
  { id: 'research', label: 'Research', icon: BookOpen },
  { id: 'projects', label: 'Projects', icon: Boxes },
  { id: 'export', label: 'Export', icon: Download },
  { id: 'collaboration', label: 'Collab', icon: Users },
];

function downloadText(fileName: string, text: string, type = 'text/plain') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

function StatTile({ label, value, detail }: { label: string; value: React.ReactNode; detail?: string }) {
  return (
    <div className="rounded-md border border-border bg-card p-4">
      <div className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">{label}</div>
      <div className="mt-2 text-2xl font-semibold text-foreground">{value}</div>
      {detail && <div className="mt-1 text-xs text-muted-foreground">{detail}</div>}
    </div>
  );
}

function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="flex min-h-44 flex-col items-center justify-center rounded-md border border-dashed border-border bg-muted/30 p-6 text-center">
      <Sparkles className="mb-3 h-5 w-5 text-primary" />
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

function useKeyboardShortcuts(setCommandOpen: (open: boolean) => void) {
  const store = useScreenplayStore();
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const mod = event.metaKey || event.ctrlKey;
      if (mod && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setCommandOpen(true);
      }
      if (mod && event.key.toLowerCase() === 's') {
        event.preventDefault();
        store.saveCurrentProject();
      }
      if (mod && event.key.toLowerCase() === 'b') {
        event.preventDefault();
        store.toggleNavigation();
      }
      if (mod && event.key === '\\') {
        event.preventDefault();
        store.setEditorLayoutMode(store.editorLayoutMode === 'split' ? 'editor' : 'split');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setCommandOpen, store]);
}

function WorkspaceTopBar({ commandOpen, setCommandOpen }: { commandOpen: boolean; setCommandOpen: (open: boolean) => void }) {
  const store = useScreenplayStore();
  const analytics = useMemo(() => analyzeScreenplay(store.document), [store.document]);

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-border bg-background px-3">
      <Button variant="ghost" size="icon" onClick={store.toggleNavigation} title="Toggle scene navigation">
        <PanelLeft className="h-4 w-4" />
      </Button>
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold">{store.document.metadata?.name || store.fileName}</div>
        <div className="text-[11px] text-muted-foreground">{analytics.totalPages} pages · {analytics.runtimeMinutes} min runtime · autosaved</div>
      </div>
      <div className="ml-auto flex items-center gap-1">
        <Button variant={store.editorLayoutMode === 'split' ? 'secondary' : 'ghost'} size="sm" onClick={() => store.setEditorLayoutMode(store.editorLayoutMode === 'split' ? 'editor' : 'split')}>
          <ChevronsUpDown className="mr-2 h-4 w-4" />Split
        </Button>
        <Button variant={store.typewriterMode ? 'secondary' : 'ghost'} size="icon" onClick={store.toggleTypewriterMode} title="Typewriter mode">
          <Focus className="h-4 w-4" />
        </Button>
        <Button variant={store.focusMode ? 'secondary' : 'ghost'} size="icon" onClick={store.toggleFocusMode} title="Focus mode">
          <Sparkles className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" onClick={store.toggleFullscreenMode} title="Fullscreen writing">
          <Expand className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" onClick={store.toggleDarkMode} title="Theme">
          {store.isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </Button>
        <Button variant="outline" size="sm" onClick={() => setCommandOpen(!commandOpen)}>
          <CommandIcon className="mr-2 h-4 w-4" />Command
        </Button>
      </div>
    </header>
  );
}

function CommandPalette({ open, setOpen }: { open: boolean; setOpen: (open: boolean) => void }) {
  const store = useScreenplayStore();
  const commands: { label: string; hint: string; run: () => void }[] = [
    { label: 'Write', hint: 'Open editor', run: () => store.setWorkspaceView('write') },
    { label: 'Story Planning', hint: 'Beat sheet and cards', run: () => store.setWorkspaceView('plan') },
    { label: 'Worldbuilding', hint: 'Characters, locations, lore', run: () => store.setWorkspaceView('world') },
    { label: 'Analytics', hint: 'Script analysis dashboard', run: () => store.setWorkspaceView('analysis') },
    { label: 'Research', hint: 'Notes and references', run: () => store.setWorkspaceView('research') },
    { label: 'Create Snapshot', hint: 'Version history', run: () => store.createSnapshot() },
    { label: 'Renumber Scenes', hint: 'Automatic scene numbering', run: () => store.renumberScenes() },
    { label: 'Toggle Split Preview', hint: 'Editor and preview', run: () => store.setEditorLayoutMode(store.editorLayoutMode === 'split' ? 'editor' : 'split') },
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-xl p-0">
        <DialogHeader className="px-4 pt-4">
          <DialogTitle>Command Palette</DialogTitle>
        </DialogHeader>
        <div className="p-2">
          {commands.map((command) => (
            <button
              key={command.label}
              className="flex w-full items-center justify-between rounded-md px-3 py-3 text-left hover:bg-accent"
              onClick={() => {
                command.run();
                setOpen(false);
              }}
            >
              <span className="text-sm font-medium">{command.label}</span>
              <span className="text-xs text-muted-foreground">{command.hint}</span>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function WriteView() {
  return <ScreenplayEditor embedded />;
}

function PlanningView() {
  const store = useScreenplayStore();
  const planning = store.document.planning!;
  const scenes = store.sceneList();

  const addBeat = () => {
    const beat: Beat = {
      id: createId('beat'),
      title: 'New Beat',
      description: '',
      act: 'Act I',
      template: store.document.metadata?.template || 'blank',
      linkedSceneIds: [],
      color: '#d9962f',
    };
    store.updatePlanning({ beats: [...planning.beats, beat] });
  };

  const addSceneCard = () => {
    store.updatePlanning({
      sceneCards: [
        ...planning.sceneCards,
        {
          id: createId('card'),
          title: `Scene Card ${planning.sceneCards.length + 1}`,
          summary: '',
          label: 'Draft',
          plotThreads: [],
          characterArcs: [],
          order: planning.sceneCards.length,
        },
      ],
    });
  };

  return (
    <ScrollArea className="h-full">
      <section className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Story Planning</h1>
            <p className="text-sm text-muted-foreground">Beat sheets, structure templates, scene cards, labels, plot threads, and character arcs.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={addBeat}><Plus className="mr-2 h-4 w-4" />Beat</Button>
            <Button onClick={addSceneCard}><Plus className="mr-2 h-4 w-4" />Scene Card</Button>
          </div>
        </div>
        <Tabs defaultValue="beats">
          <TabsList>
            <TabsTrigger value="beats">Beat Sheet</TabsTrigger>
            <TabsTrigger value="board">Scene Board</TabsTrigger>
            <TabsTrigger value="outline">Outline</TabsTrigger>
          </TabsList>
          <TabsContent value="beats" className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {planning.beats.length === 0 ? (
              <div className="md:col-span-2 xl:col-span-3">
                <EmptyState title="No beats yet" body="Start from a template in Projects, or add custom beats for your own structure." action={<Button onClick={addBeat}>Add first beat</Button>} />
              </div>
            ) : planning.beats.map((beat) => (
              <div key={beat.id} className="rounded-md border border-border bg-card p-4">
                <div className="flex items-center justify-between">
                  <Badge variant="secondary">{beat.act}</Badge>
                  <Badge>{beat.template}</Badge>
                </div>
                <Input className="mt-3" value={beat.title} onChange={(event) => store.updatePlanning({ beats: planning.beats.map((item) => item.id === beat.id ? { ...item, title: event.target.value } : item) })} />
                <Textarea className="mt-3 min-h-24" value={beat.description} onChange={(event) => store.updatePlanning({ beats: planning.beats.map((item) => item.id === beat.id ? { ...item, description: event.target.value } : item) })} placeholder="What changes in the story here?" />
              </div>
            ))}
          </TabsContent>
          <TabsContent value="board" className="mt-4">
            <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {planning.sceneCards.map((card) => (
                  <div key={card.id} className="rounded-md border border-border bg-card p-4">
                    <Badge variant="outline">{card.label}</Badge>
                    <Input className="mt-3" value={card.title} onChange={(event) => store.updatePlanning({ sceneCards: planning.sceneCards.map((item) => item.id === card.id ? { ...item, title: event.target.value } : item) })} />
                    <Textarea className="mt-3 min-h-28" value={card.summary} onChange={(event) => store.updatePlanning({ sceneCards: planning.sceneCards.map((item) => item.id === card.id ? { ...item, summary: event.target.value } : item) })} placeholder="Scene purpose, conflict, turn, reveal." />
                  </div>
                ))}
                {planning.sceneCards.length === 0 && <EmptyState title="No scene cards" body="Use cards to plan sequence, color labels, plot threads, and arcs before drafting." action={<Button onClick={addSceneCard}>Add scene card</Button>} />}
              </div>
              <div className="rounded-md border border-border bg-card p-4">
                <h2 className="text-sm font-semibold">Screenplay Scenes</h2>
                <div className="mt-3 space-y-2">
                  {scenes.map((scene) => (
                    <div key={scene.id} className="rounded-md bg-muted px-3 py-2 text-xs">
                      <span className="mr-2 font-mono">{scene.number}</span>{scene.content || 'Untitled scene'}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="outline" className="mt-4">
            <Textarea className="min-h-[420px] text-base leading-7" value={planning.outline} onChange={(event) => store.updatePlanning({ outline: event.target.value })} placeholder="Write a living outline here. Markdown-style notes are welcome." />
          </TabsContent>
        </Tabs>
      </section>
    </ScrollArea>
  );
}

function WorldView() {
  const store = useScreenplayStore();
  const world = store.document.worldbuilding!;
  const scenes = store.sceneList();

  const addCharacter = () => {
    const character: CharacterProfile = {
      id: createId('character'),
      name: 'New Character',
      aliases: [],
      biography: '',
      goals: '',
      personality: '',
      relationships: '',
      notes: '',
      linkedSceneIds: [],
    };
    store.updateWorldbuilding({ characters: [...world.characters, character] });
  };

  const addLocation = () => {
    const location: LocationProfile = {
      id: createId('location'),
      name: 'New Location',
      description: '',
      photos: [],
      timeline: '',
      linkedSceneIds: [],
    };
    store.updateWorldbuilding({ locations: [...world.locations, location] });
  };

  return (
    <ScrollArea className="h-full">
      <section className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Worldbuilding</h1>
            <p className="text-sm text-muted-foreground">Character bibles, locations, objects, lore, and direct links to scenes.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={addLocation}><Plus className="mr-2 h-4 w-4" />Location</Button>
            <Button onClick={addCharacter}><Plus className="mr-2 h-4 w-4" />Character</Button>
          </div>
        </div>
        <Tabs defaultValue="characters">
          <TabsList>
            <TabsTrigger value="characters">Characters</TabsTrigger>
            <TabsTrigger value="locations">Locations</TabsTrigger>
            <TabsTrigger value="objects">Objects</TabsTrigger>
            <TabsTrigger value="lore">Lore</TabsTrigger>
          </TabsList>
          <TabsContent value="characters" className="mt-4 grid gap-4 lg:grid-cols-2">
            {world.characters.length === 0 ? <EmptyState title="No character profiles" body="Characters discovered in the script appear in analytics; add profiles here for biography, goals, relationships, images, and notes." action={<Button onClick={addCharacter}>Add character</Button>} /> : world.characters.map((character) => (
              <div key={character.id} className="rounded-md border border-border bg-card p-4">
                <Input value={character.name} onChange={(event) => store.updateWorldbuilding({ characters: world.characters.map((item) => item.id === character.id ? { ...item, name: event.target.value } : item) })} />
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <Textarea placeholder="Biography" value={character.biography} onChange={(event) => store.updateWorldbuilding({ characters: world.characters.map((item) => item.id === character.id ? { ...item, biography: event.target.value } : item) })} />
                  <Textarea placeholder="Goals" value={character.goals} onChange={(event) => store.updateWorldbuilding({ characters: world.characters.map((item) => item.id === character.id ? { ...item, goals: event.target.value } : item) })} />
                  <Textarea placeholder="Personality" value={character.personality} onChange={(event) => store.updateWorldbuilding({ characters: world.characters.map((item) => item.id === character.id ? { ...item, personality: event.target.value } : item) })} />
                  <Textarea placeholder="Relationships and notes" value={character.relationships || character.notes} onChange={(event) => store.updateWorldbuilding({ characters: world.characters.map((item) => item.id === character.id ? { ...item, relationships: event.target.value } : item) })} />
                </div>
              </div>
            ))}
          </TabsContent>
          <TabsContent value="locations" className="mt-4 grid gap-4 lg:grid-cols-2">
            {world.locations.length === 0 ? <EmptyState title="No locations yet" body="Track descriptions, timelines, photos, and connected scenes for every important place." action={<Button onClick={addLocation}>Add location</Button>} /> : world.locations.map((location) => (
              <div key={location.id} className="rounded-md border border-border bg-card p-4">
                <Input value={location.name} onChange={(event) => store.updateWorldbuilding({ locations: world.locations.map((item) => item.id === location.id ? { ...item, name: event.target.value } : item) })} />
                <Textarea className="mt-3" placeholder="Description" value={location.description} onChange={(event) => store.updateWorldbuilding({ locations: world.locations.map((item) => item.id === location.id ? { ...item, description: event.target.value } : item) })} />
                <div className="mt-3 text-xs text-muted-foreground">{scenes.length} scenes available to link.</div>
              </div>
            ))}
          </TabsContent>
          <TabsContent value="objects" className="mt-4">
            <EmptyState title="Object tracking is ready" body="Props, weapons, vehicles, and story objects use the same linked-scene model and can be added as the production bible grows." />
          </TabsContent>
          <TabsContent value="lore" className="mt-4">
            <EmptyState title="Lore timeline is ready" body="Rules, events, notes, and continuity records are modeled in the project file for offline-first expansion." />
          </TabsContent>
        </Tabs>
      </section>
    </ScrollArea>
  );
}

function AnalysisView() {
  const { document } = useScreenplayStore();
  const analytics = useMemo(() => analyzeScreenplay(document), [document]);
  const maxSceneWords = Math.max(1, ...analytics.scenes.map((scene) => scene.wordCount));

  return (
    <ScrollArea className="h-full">
      <section className="mx-auto max-w-6xl space-y-6 p-6">
        <div>
          <h1 className="text-2xl font-semibold">Script Analysis</h1>
          <p className="text-sm text-muted-foreground">Screenplay-aware statistics, pacing, character rankings, locations, interactions, and consistency warnings.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <StatTile label="Pages" value={analytics.totalPages} detail={`${analytics.totalWords} words`} />
          <StatTile label="Runtime" value={`${analytics.runtimeMinutes} min`} detail={`${analytics.readingTimeMinutes} min read`} />
          <StatTile label="Dialogue" value={`${analytics.dialogueRatio}%`} detail={`${analytics.actionRatio}% action`} />
          <StatTile label="Average Scene" value={analytics.averageSceneLength} detail="lines per scene" />
        </div>
        <div className="grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
          <div className="rounded-md border border-border bg-card p-4">
            <h2 className="text-sm font-semibold">Scene Pacing</h2>
            <div className="mt-4 space-y-3">
              {analytics.scenes.map((scene) => (
                <div key={scene.id}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span>{scene.number}. {scene.heading}</span>
                    <span className="text-muted-foreground">{scene.estimatedMinutes} min</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted">
                    <div className="h-2 rounded-full bg-primary" style={{ width: `${Math.max(6, (scene.wordCount / maxSceneWords) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <div className="rounded-md border border-border bg-card p-4">
              <h2 className="text-sm font-semibold">Character Rankings</h2>
              <div className="mt-3 space-y-2">
                {analytics.characters.slice(0, 8).map((character) => (
                  <div key={character.name} className="flex justify-between text-sm">
                    <span>{character.name}</span>
                    <span className="text-muted-foreground">{character.dialogueWords} words</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-md border border-border bg-card p-4">
              <h2 className="text-sm font-semibold">Common Locations</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {analytics.locations.map((location) => <Badge key={location.name} variant="secondary">{location.name} · {location.count}</Badge>)}
              </div>
            </div>
          </div>
        </div>
      </section>
    </ScrollArea>
  );
}

function ResearchView() {
  const store = useScreenplayStore();
  const research = store.document.research!;
  const addNote = () => {
    const note: ResearchItem = {
      id: createId('research'),
      title: 'New Research Note',
      type: 'markdown',
      content: '',
      linkedSceneIds: [],
      createdAt: new Date().toISOString(),
    };
    store.updateResearch({ items: [note, ...research.items] });
  };

  return (
    <ScrollArea className="h-full">
      <section className="mx-auto max-w-6xl space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Research Workspace</h1>
            <p className="text-sm text-muted-foreground">Markdown notes, image/PDF/link references, moodboards, and scene-linked sources.</p>
          </div>
          <Button onClick={addNote}><Plus className="mr-2 h-4 w-4" />Note</Button>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {research.items.length === 0 ? <EmptyState title="No research attached" body="Create notes for interviews, links, PDFs, image references, and moodboards. Everything stays in the local project data." action={<Button onClick={addNote}>Create note</Button>} /> : research.items.map((item) => (
            <div key={item.id} className="rounded-md border border-border bg-card p-4">
              <div className="flex gap-2">
                <Input value={item.title} onChange={(event) => store.updateResearch({ items: research.items.map((entry) => entry.id === item.id ? { ...entry, title: event.target.value } : entry) })} />
                <Select value={item.type} onValueChange={(type: ResearchItem['type']) => store.updateResearch({ items: research.items.map((entry) => entry.id === item.id ? { ...entry, type } : entry) })}>
                  <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="markdown">Markdown</SelectItem>
                    <SelectItem value="image">Image</SelectItem>
                    <SelectItem value="pdf">PDF</SelectItem>
                    <SelectItem value="link">Link</SelectItem>
                    <SelectItem value="moodboard">Moodboard</SelectItem>
                    <SelectItem value="reference">Reference</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Textarea className="mt-3 min-h-40" value={item.content} onChange={(event) => store.updateResearch({ items: research.items.map((entry) => entry.id === item.id ? { ...entry, content: event.target.value } : entry) })} placeholder="Notes, markdown, citations, or attachment description." />
            </div>
          ))}
        </div>
      </section>
    </ScrollArea>
  );
}

function SearchPanel() {
  const store = useScreenplayStore();
  const [replaceWith, setReplaceWith] = useState('');
  const results = useMemo(() => globalSearch(store.document, store.searchQuery), [store.document, store.searchQuery]);

  return (
    <aside className="hidden w-80 shrink-0 border-l border-border bg-background p-4 xl:block">
      <div className="flex items-center gap-2">
        <Search className="h-4 w-4 text-muted-foreground" />
        <Input value={store.searchQuery} onChange={(event) => store.setSearchQuery(event.target.value)} placeholder="Global search" />
      </div>
      <div className="mt-3 flex gap-2">
        <Input value={replaceWith} onChange={(event) => setReplaceWith(event.target.value)} placeholder="Replace with" />
        <Button variant="outline" size="icon" onClick={() => store.replaceInDocument(store.searchQuery, replaceWith)} title="Replace in script">
          <Replace className="h-4 w-4" />
        </Button>
      </div>
      <Separator className="my-4" />
      <ScrollArea className="h-[calc(100vh-180px)] pr-3">
        <div className="space-y-2">
          {results.map((result) => (
            <button
              key={result.id}
              className="w-full rounded-md border border-border bg-card p-3 text-left hover:bg-accent"
              onClick={() => result.lineId && store.setActiveLine(result.lineId)}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{result.title}</span>
                <Badge variant="secondary">{result.area}</Badge>
              </div>
              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{result.excerpt || 'No excerpt'}</p>
            </button>
          ))}
          {store.searchQuery && results.length === 0 && <p className="text-sm text-muted-foreground">No matches.</p>}
        </div>
      </ScrollArea>
    </aside>
  );
}

function ProjectView() {
  const store = useScreenplayStore();
  return (
    <ScrollArea className="h-full">
      <section className="mx-auto max-w-5xl space-y-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Projects</h1>
            <p className="text-sm text-muted-foreground">Multiple offline projects, recents, autosave, templates, snapshots, duplicate, and archive.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => store.duplicateProject()}>Duplicate</Button>
            <Button onClick={() => store.newDocument('three-act')}><Plus className="mr-2 h-4 w-4" />Three-act Project</Button>
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {store.projects.filter((project) => !project.archived).map((project) => (
            <div key={project.id} className="rounded-md border border-border bg-card p-4">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-semibold">{project.name}</h2>
                  <p className="text-xs text-muted-foreground">Updated {new Date(project.updatedAt).toLocaleString()}</p>
                </div>
                <Badge>{project.template || 'blank'}</Badge>
              </div>
              <div className="mt-4 flex gap-2">
                <Button size="sm" onClick={() => store.openProject(project.id)}>Open</Button>
                <Button size="sm" variant="outline" onClick={() => store.archiveProject(project.id)}><Archive className="mr-2 h-4 w-4" />Archive</Button>
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-md border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold"><History className="mr-2 inline h-4 w-4" />Version History</h2>
            <Button size="sm" variant="outline" onClick={() => store.createSnapshot()}><Save className="mr-2 h-4 w-4" />Snapshot</Button>
          </div>
          <div className="mt-3 space-y-2">
            {(store.document.versions || []).map((snapshot) => (
              <div key={snapshot.id} className="flex items-center justify-between rounded-md bg-muted px-3 py-2 text-sm">
                <span>{snapshot.label}</span>
                <Button size="sm" variant="ghost" onClick={() => store.restoreSnapshot(snapshot.id)}>Restore</Button>
              </div>
            ))}
            {(!store.document.versions || store.document.versions.length === 0) && <p className="text-sm text-muted-foreground">No snapshots yet.</p>}
          </div>
        </div>
      </section>
    </ScrollArea>
  );
}

function ExportView() {
  const store = useScreenplayStore();
  const analytics = useMemo(() => analyzeScreenplay(store.document), [store.document]);
  const markdown = `# ${store.document.titlePage.title}\n\n${store.document.lines.map((line) => `${line.type === 'scene-heading' ? '## ' : ''}${line.content}`).join('\n\n')}`;
  const report = JSON.stringify({ title: store.document.titlePage.title, analytics }, null, 2);
  return (
    <ScrollArea className="h-full">
      <section className="mx-auto max-w-5xl space-y-6 p-6">
        <div>
          <h1 className="text-2xl font-semibold">Export Center</h1>
          <p className="text-sm text-muted-foreground">PDF styling, print preview preparation, title pages, reports, statistics, Fountain, JSON, and Markdown.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <Button className="h-24 justify-start" variant="outline" onClick={() => exportToPdf(store.document, true)}><Download className="mr-3 h-5 w-5" />Styled PDF with title page</Button>
          <Button className="h-24 justify-start" variant="outline" onClick={() => downloadText(`${store.fileName}.fountain`, exportFountain(store.document))}><Download className="mr-3 h-5 w-5" />Fountain</Button>
          <Button className="h-24 justify-start" variant="outline" onClick={() => downloadText(`${store.fileName}.md`, markdown)}><Download className="mr-3 h-5 w-5" />Markdown</Button>
          <Button className="h-24 justify-start" variant="outline" onClick={() => downloadText(`${store.fileName}-statistics.json`, report, 'application/json')}><Download className="mr-3 h-5 w-5" />Statistics report</Button>
          <Button className="h-24 justify-start" variant="outline" onClick={() => downloadText(`${store.fileName}-characters.json`, JSON.stringify(analytics.characters, null, 2), 'application/json')}><Download className="mr-3 h-5 w-5" />Character report</Button>
          <Button className="h-24 justify-start" variant="outline" onClick={() => downloadText(`${store.fileName}-scenes.json`, JSON.stringify(analytics.scenes, null, 2), 'application/json')}><Download className="mr-3 h-5 w-5" />Scene report</Button>
        </div>
      </section>
    </ScrollArea>
  );
}

function CollaborationView() {
  const store = useScreenplayStore();
  return (
    <ScrollArea className="h-full">
      <section className="mx-auto max-w-5xl space-y-6 p-6">
        <div>
          <h1 className="text-2xl font-semibold">Collaboration Preparation</h1>
          <p className="text-sm text-muted-foreground">The project model is ready for comments, suggestions, shared editing, presence, and conflict resolution. Backend sync can plug into these fields later.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <StatTile label="Comments" value={store.document.collaboration?.comments.length || 0} detail="thread model ready" />
          <StatTile label="Suggestions" value={store.document.collaboration?.suggestions.length || 0} detail="accept/reject states ready" />
          <StatTile label="Presence" value={store.document.collaboration?.presence.length || 0} detail="cursor ownership model ready" />
          <StatTile label="Conflict Strategy" value={store.document.collaboration?.conflictStrategy || 'crdt-ready'} detail="prepared for shared editing" />
        </div>
      </section>
    </ScrollArea>
  );
}

function CenterPane() {
  const view = useScreenplayStore((state) => state.workspaceView);
  const content = (() => {
    if (view === 'write') return <WriteView />;
    if (view === 'plan') return <PlanningView />;
    if (view === 'world') return <WorldView />;
    if (view === 'analysis') return <AnalysisView />;
    if (view === 'research') return <ResearchView />;
    if (view === 'projects') return <ProjectView />;
    if (view === 'export') return <ExportView />;
    return <CollaborationView />;
  })();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={view}
        className="h-full"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.16, ease: 'easeOut' }}
      >
        {content}
      </motion.div>
    </AnimatePresence>
  );
}

export default function ScreenplayWorkspace() {
  const store = useScreenplayStore();
  const [commandOpen, setCommandOpen] = useState(false);
  useKeyboardShortcuts(setCommandOpen);

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      {!store.focusMode && (
        <aside className="flex w-16 shrink-0 flex-col items-center border-r border-border bg-sidebar py-3">
          <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <FileText className="h-5 w-5" />
          </div>
          <nav className="flex flex-1 flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Button
                  key={item.id}
                  variant={store.workspaceView === item.id ? 'secondary' : 'ghost'}
                  size="icon"
                  title={item.label}
                  onClick={() => store.setWorkspaceView(item.id)}
                >
                  <Icon className="h-4 w-4" />
                </Button>
              );
            })}
          </nav>
          <Button variant="ghost" size="icon" title="Settings">
            <Settings2 className="h-4 w-4" />
          </Button>
        </aside>
      )}
      <main className="flex min-w-0 flex-1 flex-col">
        {!store.focusMode && <WorkspaceTopBar commandOpen={commandOpen} setCommandOpen={setCommandOpen} />}
        <div className="flex min-h-0 flex-1">
          <div className="min-w-0 flex-1">
            <CenterPane />
          </div>
          {!store.focusMode && <SearchPanel />}
        </div>
      </main>
      <CommandPalette open={commandOpen} setOpen={setCommandOpen} />
    </div>
  );
}
