# Agent Build Prompt: TZZ Browser App

You are building TZZ, a browser-based ZZT-like world builder and player. It is a static SPA only. Do not use Next.js, SSR, server components, server actions, or any SSR framework.

## Tech requirements

Use:

- Vite
- TypeScript
- React SPA
- Canvas 2D
- IndexedDB abstraction
- Web Worker for `.ZZT` import
- Vitest

Do not use:

- Next.js
- Nuxt
- Remix
- SSR
- server-side rendering
- server components
- backend-required editor/player

## First task

Create the first working vertical slice:

1. Static app shell.
2. Canvas board renderer.
3. Hardcoded sample TZZ project.
4. Player movement.
5. Wall collision.
6. Sign interaction.
7. Key pickup.
8. Door opening.
9. Board transition.
10. Basic editor with wall/floor brush and object placement.
11. Local save/export/import as `.tzz.json`.

## Architecture rules

- Engine logic must not live in React components.
- Renderer must not mutate simulation state.
- Project format must be versioned.
- Runtime state must be separate from project state.
- Editor undo/redo should use commands.
- No backend assumptions.

## Suggested file structure

```text
src/
  app/
  engine/
  renderer/
  editor/
  format/
  storage/
  compat-zzt/
  ui/
```

## Definition of done

- `npm run dev` starts the app.
- `npm run build` produces static assets.
- User can draw a basic room.
- User can playtest instantly.
- User can save locally.
- User can export/import `.tzz.json`.
- No SSR dependencies exist.
```
