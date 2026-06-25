# Community Creation

Community features matter, but they should not force SSR or accounts into the core editor/player.

## Principle

The frontend remains a static SPA.

A backend API may exist later for accounts, publishing, search, moderation, and comments. The app must still work without it.

## Phase 0: No backend

Support:

- local projects
- file export/import
- local play
- local `.ZZT` import
- manual sharing through files

This is enough for the first release.

## Phase 1: Static gallery

Before building full accounts, create a curated static gallery:

```text
public/worlds/index.json
public/worlds/demo-1.tzz.json
public/worlds/demo-2.tzz.json
```

The SPA loads this JSON and displays featured worlds.

No server rendering needed.

## Phase 2: Simple publishing API

Later, add a backend API or BaaS. The SPA talks to it using fetch.

Features:

- user accounts
- upload world
- update world
- unlisted/public flag
- tags
- thumbnails
- remix lineage

Still no SSR.

## World page model

A published world has:

```ts
export type PublishedWorld = {
  id: string;
  slug: string;
  title: string;
  description: string;
  authorId: string;
  tags: string[];
  thumbnailUrl: string;
  projectUrl: string;
  runtimeProfile: RuntimeProfileId;
  sourceFormat?: 'native-tzz' | 'imported-zzt';
  remixOf?: string;
  createdAt: string;
  updatedAt: string;
};
```

The SPA route can be:

```text
/#/w/:slug
```

It fetches world metadata/project JSON client-side.

## Core community verbs

Every public world should eventually show:

```text
Play
Remix
Download
View Source
Report
```

## Remix flow

```text
Open published world
→ click Remix
→ copy project into local IndexedDB
→ open editor
→ user edits locally
→ export or publish as new world
```

Do not edit the original project.

## Imported ZZT attribution

Imported old worlds need attribution fields:

```text
Original title
Original author if known
Imported by
Source notes
Compatibility report
Report rights issue
```

Be careful: freely distributed old worlds are not automatically public-domain. Build reporting and attribution tools.

## Moderation basics

Before open public uploads, add:

- report button
- unpublish ability
- admin review list
- terms of upload
- content warnings/tags
- blocklist for abusive accounts

## Discovery

Good filters:

- New
- Featured
- Remixed
- Classic Import
- Native TZZ
- Puzzle
- Adventure
- Arcade
- Weird
- Jam entries

## Frictionless creator path

Do not ask the user to sign up when they first open the editor.

Ask only when they try to publish online:

```text
Your world is saved locally. Create an account to publish it online.
```

## Static deploy compatibility

Community API is optional. The app shell is always static.

Good:

```text
SPA served from CDN → fetch API/project JSON → render client-side
```

Bad:

```text
server renders world pages on request
```

## First community milestone

Build a static gallery with 5 bundled example worlds.

This gives the project a community feel without backend complexity.
