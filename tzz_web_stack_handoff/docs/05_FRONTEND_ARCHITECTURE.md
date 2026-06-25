# Frontend Architecture

TZZ is a static single-page application. The frontend owns the full creation and play experience.

## Top-level app modes

```text
Home
Play
Edit
Import
Projects
Settings
```

Suggested routes:

```text
/#/
/#/play/:projectId
/#/edit/:projectId
/#/import
/#/projects
```

Use hash routing initially so static deployment works everywhere.

## State layers

Separate state into four layers:

### 1. Project state

The actual TZZ project data:

- boards
- objects
- scripts
- assets
- metadata

This is persisted.

### 2. Runtime state

Temporary play state:

- current board
- object runtime state
- inventory
- health
- flags
- timers

This is usually reset when playtest restarts.

### 3. Editor state

UI-specific editing state:

- selected tool
- selected tile/object
- selected board
- selection rectangle
- inspector tab
- undo/redo stack
- dirty flag

Some of this may be persisted as editor preferences, but not part of the playable world.

### 4. App state

Global UI state:

- current route
- open modal
- import progress
- save status
- user settings
- theme

## Recommended store

Use Zustand or a small custom store.

Avoid a giant global store that mixes project data, runtime state, editor UI, and app status into one blob.

Suggested stores:

```text
useProjectStore
useEditorStore
useRuntimeStore
useAppStore
```

## Canvas integration

`BoardCanvas` should be a thin component:

1. Gets current board snapshot.
2. Gets editor overlays.
3. Delegates drawing to `CanvasRenderer`.
4. Converts pointer events into editor commands.

Do not do grid rendering directly in JSX.

## Input model

Use commands, not raw key behavior inside objects.

```ts
export type PlayerCommand =
  | { type: 'move'; dx: number; dy: number }
  | { type: 'shoot'; dx: number; dy: number }
  | { type: 'wait' }
  | { type: 'confirm' }
  | { type: 'cancel' };
```

Editor and play modes can map input differently.

## UI layout

Recommended desktop editor layout:

```text
┌──────────────────────────────────────────────┐
│ Top toolbar: Play Save Import Export Publish │
├──────────────┬───────────────────┬───────────┤
│ Boards       │ Canvas            │ Inspector │
│ Palette      │                   │ Script    │
│ Tools        │                   │ Props     │
└──────────────┴───────────────────┴───────────┘
```

The canvas should remain central. Side panels should collapse.

## Play mode layout

Keep play mode clean:

```text
┌────────────────────────────────────┐
│ game canvas                         │
├────────────────────────────────────┤
│ health ammo gems keys score         │
└────────────────────────────────────┘
```

Add optional classic text-mode frame later.

## Import flow

```text
User drops .ZZT file
→ app sends ArrayBuffer to Web Worker
→ worker returns progress events
→ worker returns ZztImportResult
→ app shows import report
→ user opens imported project
```

The importer should never freeze the UI.

## Error handling

Show friendly errors:

- invalid file
- unsupported world version
- parsing failed at byte offset
- import completed with warnings
- local storage quota exceeded

For developer builds, include stack traces behind a debug toggle.

## Offline behavior

TZZ should work offline once loaded:

- local projects in IndexedDB
- imported files stored locally
- no login required
- export works offline

PWA caching can be added later. Do not require it for the core architecture.

## Static hosting compatibility

Do not depend on:

- request-time rendering
- edge functions
- server middleware
- server route handlers
- environment-specific loaders

The built app should be openable from static hosting with only browser APIs.
