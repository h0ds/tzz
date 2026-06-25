# Web Stack

This project should be a static, browser-only SPA. It must not use server-side rendering.

## Recommended stack

### Core

```text
Vite
TypeScript
React + Vite template
Canvas 2D
Web Workers
IndexedDB
Vitest
Playwright later
```

React is recommended because it is familiar to many contributors and works well for editor UI. The game/editor engine must not depend on React directly. React should be the shell around engine packages.

A Svelte + Vite SPA is also viable, but do not use SvelteKit unless configured as fully static and still approved by the project. Simpler rule: avoid SvelteKit for now.

## Why Vite

Vite gives fast local development and produces static optimized production assets. That matches the no-SSR requirement and keeps deployment simple.

## Why Canvas 2D first

TZZ is a grid engine. Canvas 2D is enough for:

- glyph rendering
- tiles
- palette effects
- blinking cursor
- simple animation
- board previews
- thumbnail generation

Do not start with WebGL unless Canvas becomes a proven bottleneck.

## Why Web Workers

`.ZZT` import should happen off the main UI thread.

Use workers for:

- binary parsing
- decompression
- import report generation
- compatibility analysis
- batch thumbnail generation later

Main thread handles:

- editor UI
- rendering
- input
- project state

## Why IndexedDB

Use IndexedDB for local projects because TZZ projects may contain large structured data, imported legacy files, screenshots, thumbnails, and eventually blobs. LocalStorage is too small and too crude for this.

Use a small wrapper such as Dexie only if it speeds development. Keep the persistence layer abstract so Dexie can be replaced.

## Suggested dependencies

### Required early

```text
vite
typescript
react
react-dom
zustand or jotai
zod
vitest
```

### Useful soon

```text
dexie
jszip
monaco-editor
@vitejs/plugin-react
playwright
```

### Avoid early

```text
phaser
pixi.js
three.js
redux-toolkit
xstate
next
nuxt
remix
sveltekit
```

This does not mean these are bad tools. They are just unnecessary for the first TZZ vertical slice.

## Build output

The production output should be plain static files:

```text
dist/
  index.html
  assets/*.js
  assets/*.css
  assets/*.wasm maybe later
```

This must run from a static host.

## Routing

Prefer hash routing for maximum static-host compatibility:

```text
/#/
/#/play/local-project-id
/#/edit/local-project-id
/#/import
```

Later, if using a host with rewrite rules, browser history routing is acceptable. The app must still not require SSR.

## Development command shape

Example setup:

```bash
npm create vite@latest tzz -- --template react-ts
cd tzz
npm install
npm run dev
```

Then refactor into a monorepo only once packages start to emerge. Do not over-monorepo before the first board renders.

## Package boundary rule

The engine, renderer, converter, and world format should be framework-agnostic TypeScript packages.

React components should call these packages, not contain their logic.

Good:

```text
packages/engine
packages/format
packages/compat-zzt
apps/web/src/ui
```

Bad:

```text
all game logic inside React components
```

## No SSR enforcement

Add this note to the root README and contributing guide:

```text
TZZ is a static SPA. Do not add Next.js, SSR, server components, or server-first routing. Backend APIs may be added later for publishing, but the editor/player must remain usable without a backend.
```
