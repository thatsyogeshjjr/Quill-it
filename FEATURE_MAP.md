# ScriptQuill Feature Map

## Preserved Core

- Line-based screenplay editing remains powered by `ScriptLine`.
- Existing element types are unchanged: scene heading, action, character, dialogue, parenthetical, transition, and centered.
- Existing keyboard behavior remains: Enter creates the next logical element, Tab cycles type, Shift+Tab cycles backward, arrows move between lines, Backspace deletes empty lines, and undo/redo continue to work.
- Title page editing, Fountain import/export, JSON/Trelby-style save/open, PDF export, local storage, dark mode, zoom, and status statistics are retained.

## Modern Editor

- Workspace shell with minimal icon navigation.
- Split editor/preview mode.
- Preview-only mode support in state.
- Typewriter mode with active-line centering.
- Focus mode and fullscreen writing.
- Scene minimap/navigation panel.
- Smooth scrolling and CSS rendering hints for large scripts.
- Improved typography with Courier Prime for screenplay pages and Inter for the app shell.

## Screenplay Intelligence

- Derived screenplay analytics in `src/features/analysis/screenplayAnalysis.ts`.
- Character database data model with aliases, biography, goals, personality, relationships, images, notes, and linked scenes.
- Character rankings, dialogue words, appearances, first scene, speaking time estimate, and duplicate-character hints.
- Dialogue/action ratios, reading time, runtime estimate, page estimate, average scene length, longest scenes, locations, word frequency, interactions, and consistency warnings.
- Automatic scene numbering action.

## Worldbuilding

- Character profiles.
- Location profiles.
- Typed object records for props, weapons, vehicles, artifacts, and other story objects.
- Lore records for timeline items, events, rules, and notes.
- All worldbuilding records are designed to link directly to screenplay scene IDs.

## Story Planning

- Beat sheet model.
- Three-act, Hero's Journey, Save the Cat, and blank template support.
- Story outline.
- Scene cards with labels, plot threads, character arcs, and script scene references.
- Board-style UI prepared for drag-and-drop ordering.

## Research

- Research workspace with typed records for Markdown, image, PDF, link, moodboard, and reference items.
- Scene linking fields on every research item.
- Offline-first storage in project data.

## Project Management

- Multiple local projects.
- Recent project index.
- Autosave into local storage.
- Duplicate project.
- Archive project.
- Project templates.
- Snapshot creation and restore.

## Collaboration Preparation

- Project data includes comments, suggestions, presence indicators, and conflict strategy.
- No backend is implemented yet.
- The model is ready for a sync adapter, presence service, and conflict-resolution UI.

## Search And Productivity

- Global search across script, characters, locations, lore, beats, and research.
- Replace across screenplay lines.
- Command palette.
- Quick view switching.
- Keyboard shortcuts for save, command palette, scene navigation toggle, and split preview.

## Export

- PDF export through existing jsPDF engine.
- Fountain export.
- Markdown export.
- Statistics JSON export.
- Character report export.
- Scene report export.

## UI System

- shadcn/ui primitives.
- Tailwind CSS tokens.
- Framer Motion transitions.
- Docked navigation and collapsible panels.
- Accessible contrast tokens for light and dark themes.
- Responsive screenplay page constraints.
