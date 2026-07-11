# ScriptQuill

ScriptQuill is an offline-first creative writing workspace for screenplays. It preserves the original line-based screenplay editor and formatting engine, then layers on project management, planning, worldbuilding, research, analytics, search, and export tooling.

## What It Does

- Screenplay editor with automatic element flow, keyboard-first navigation, undo/redo, title pages, Fountain import/export, JSON/Trelby-style saves, and PDF export.
- Modern writing modes: split editor/preview, typewriter mode, focus mode, fullscreen mode, smooth scrolling, scene navigation, and rendering hints for large scripts.
- Screenplay intelligence: scene extraction, runtime estimates, dialogue/action ratios, character rankings, location counts, word frequency, duplicate-character hints, and dialogue consistency warnings.
- Worldbuilding: character and location profiles, with typed project data ready for objects, lore, images, relationships, and scene linking.
- Story planning: beat sheet, three-act/Hero's Journey/Save the Cat-ready template data, outline, and scene cards.
- Research workspace: local Markdown-style notes and typed attachment records for links, PDFs, images, moodboards, and references.
- Project management: multiple local projects, recent projects, autosave, duplicate, archive, templates, snapshots, and restore.
- Collaboration-ready data model: comments, suggestions, presence indicators, and conflict strategy fields are prepared for a future backend.
- Export center: PDF, Fountain, Markdown, statistics, character reports, and scene reports.
- Global search and replace across script, worldbuilding, planning, lore, and research.

## Tech Stack

- React 18
- TypeScript
- Vite
- Zustand
- shadcn/ui primitives
- Tailwind CSS
- Framer Motion
- jsPDF

## Getting Started

```sh
npm install
npm run dev
```

Production build:

```sh
npm run build
```

Tests:

```sh
npm test
```

## Architecture

The canonical screenplay remains `ScreenplayDocument.lines`. The original editor behavior is preserved in `src/components/screenplay/ScriptLine.tsx`, including Enter/Tab flow, auto-detection, selection, and line deletion. New product features read from or attach metadata beside that document instead of replacing the formatting engine.

Key folders:

- `src/components/screenplay`: screenplay editor, line rendering, title page, menu/status components.
- `src/features/workspace`: main product shell, navigation, command palette, dashboards, project views.
- `src/features/analysis`: screenplay-aware analytics and global search.
- `src/store`: Zustand state for screenplay editing, local projects, modes, snapshots, and search/replace.
- `src/types`: shared screenplay, project, planning, worldbuilding, research, export, and collaboration types.
- `src/utils`: import/export helpers for Fountain and PDF.

## Developer Notes

- Keep screenplay formatting behavior in the editor components and pure helpers.
- Keep analytics derived from the document where possible.
- Add new feature data as typed optional fields on `ScreenplayDocument` or as separate feature modules that can hydrate from older documents.
- Prefer local storage-compatible structures until a backend is introduced.
- Future collaboration should sync operation-level changes against the prepared `collaboration` model rather than mutating UI-only state.

## Roadmap

- True row/window virtualization for very large scripts.
- Drag-and-drop scene board ordering with keyboard alternatives.
- Rich linked-scene pickers for worldbuilding, research, objects, and lore.
- Print preview with watermark controls and custom title page templates.
- Conflict-resolution UI and backend sync adapter.
- Optional cloud backup and team sharing.
