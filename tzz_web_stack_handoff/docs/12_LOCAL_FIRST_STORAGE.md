# Local-First Storage

TZZ must be usable without an account and without a backend.

## Required local-first features

Users must be able to:

- create a project
- autosave locally
- manually save locally
- export project file
- import project file
- import `.ZZT`
- keep multiple drafts
- recover after refresh

## Storage layers

### In-memory

Active project and runtime state.

### IndexedDB

Persistent local projects, imports, thumbnails, settings.

### File import/export

Portable project files.

## Why IndexedDB

TZZ projects may include:

- many boards
- imported original `.ZZT` files
- compatibility reports
- thumbnails
- screenshots
- assets later

IndexedDB is suited to larger structured client-side data and blobs. LocalStorage should only be used for tiny preferences if used at all.

## Local project record

```ts
export type LocalProjectRecord = {
  id: string;
  title: string;
  updatedAt: string;
  createdAt: string;
  thumbnail?: Blob;
  project: TzzProject;
};
```

## Autosave

Autosave rules:

- debounce after edits
- save on playtest start
- save on route change
- save on visibility change if dirty
- show save status

UI statuses:

```text
Saved
Saving...
Unsaved changes
Save failed
Storage full
```

## Import/export

### Export `.tzz.json`

Create a Blob and browser download.

### Import `.tzz.json`

Use file picker or drag/drop.

### Import `.ZZT`

Send ArrayBuffer to converter worker.

## Project list

Local projects screen:

```text
Recent Projects
- thumbnail
- title
- updated date
- runtime profile
- imported from ZZT badge
- open/edit/play/export/delete
```

## Recovery

If the app crashes or reloads:

- offer to restore last autosaved project
- never discard unsaved work silently

## Sharing without backend

Before community backend exists, support:

- export `.tzz.json`
- export `.tzz`
- export standalone static HTML later
- import from file

Maybe later:

- encoded small worlds in URL hash
- publish to GitHub gist/manual file hosting

Do not block sharing on accounts.

## Storage quota handling

If IndexedDB quota fails:

- show clear error
- offer project export
- allow deleting older local projects

## Privacy

Local projects stay in the user's browser unless exported or published.

Make this explicit in the UI.
