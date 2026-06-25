# Non-Negotiables

These are the hard rules for the TZZ project.

## Stack rules

### Must use

- Static single-page app.
- Vite.
- TypeScript.
- Browser APIs.
- Canvas 2D renderer to start.
- Web Workers for expensive `.ZZT` parsing/conversion.
- IndexedDB for local project storage.
- Import/export files for frictionless sharing.

### Must not use

- Next.js.
- Server-side rendering.
- Server components.
- SSR route loaders.
- Server actions.
- Frameworks that require a server runtime for normal operation.
- Heavy game engine wrappers before the core grid engine is proven.

## UX rules

### No account required for the core loop

Users must be able to:

- open the app
- play worlds
- create a world
- save locally
- export a project
- import a project
- import `.ZZT`

without making an account.

### One-click playtest

The editor must have a direct playtest button. Do not force creators through build/export steps.

### No install required

The whole app should run in the browser. PWA install can be added later, but cannot be required.

### Fast first success

A new creator should make a room with a sign, key, and door in under five minutes.

## Compatibility rules

### Preserve before modernizing

When importing old `.ZZT` files, do not immediately flatten old behavior into modern approximations.

Preserve:

- original file bytes if possible
- board data
- stat element data
- object code
- source mapping between legacy objects and TZZ objects
- import warnings

### Compatibility is a profile

Do not pollute the modern engine with legacy weirdness by default.

Use runtime profiles:

```text
tzz-modern
zzt-3.2-compatible
super-zzt-compatible-later
```

### Import reports are required

Every `.ZZT` import should produce a report that lists what worked, what did not, and what may behave differently.

## Scope rules

### Do not start with community backend

Build local creation, play, import, and export first.

Community publishing comes after the editor/player is fun.

### Do not start with perfect ZZT compatibility

Start with visual import and board inspection. Then add playable compatibility incrementally.

### Do not start with multiplayer

Multiplayer is a later platform feature, not an MVP requirement.

### Do not start with custom asset marketplaces

TZZ's core is tile worlds, object logic, and remixing.

## Technical rules

### Deterministic engine

The engine should run in deterministic ticks. ZZT-like gameplay benefits from predictable, board-game-like logic.

### Small data model

Keep the world format simple, inspectable, and migratable.

### Test old quirks explicitly

Compatibility cannot be vibes-based. Use tiny test worlds and regression tests.

## Brand rule

Do not position TZZ as a pure ZZT replacement.

Position it as:

> a modern browser-based creation platform inspired by ZZT, with legacy import and compatibility support.
