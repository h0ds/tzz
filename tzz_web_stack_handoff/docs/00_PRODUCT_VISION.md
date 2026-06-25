# Product Vision

## One-line pitch

**TZZ is a browser-based ZZT-like game maker: old-school tile worlds, modern Mario Maker-style creation tools, and compatibility handlers for classic `.ZZT` files.**

## The feeling

TZZ should feel like:

- ZZT's weird programmable tile worlds.
- Mario Maker's instant creation/playtesting loop.
- Bitsy's low-friction browser creation.
- itch.io's community/remix energy.
- A tiny toy-computer world builder, not a heavy engine.

The creator should not feel like they opened Unity. They should feel like they opened a playful world machine.

## The main audience

### 1. Nostalgia / preservation users

They want to drag in an old `.ZZT` file and see it work in a browser.

They care about:

- compatibility
- original colors and behavior
- object scripts
- import reports
- old-world browsing
- accurate preservation where practical

### 2. Modern creators

They may not know what ZZT is. They want to make weird little games quickly.

They care about:

- no install
- instant playtest
- easy tiles and objects
- friendly scripting
- remixing
- publishing
- thumbnails and sharing links

### 3. Open-source contributors

They want a clear project shape where they can add:

- import handlers
- compatibility tests
- object types
- renderer themes
- editor tools
- example worlds
- documentation

## Product pillars

### 1. Local-first creation

A user can create without accounts. Everything should work in the browser with local storage and export/import.

### 2. Import old worlds

Classic `.ZZT` content should be imported into the modern project model with preserved legacy metadata.

### 3. Modern tools, not old pain

New TZZ worlds should use modern editor interactions: brush tools, undo/redo, search, object inspector, script diagnostics, board graph, and instant testing.

### 4. Play, edit, remix

Every world should ideally have three primary verbs:

```text
Play
Edit
Remix
```

### 5. Browser-native and static deployable

The app must be a static SPA. No SSR. No Next.js. No hidden server rendering dependency.

## What TZZ is not

TZZ is not just an emulator.

It is not a giant general-purpose game engine.

It is not a pixel-art marketplace.

It is not multiplayer-first.

It is not a full clone of every ZZT fork on day one.

## North star user story

> I find a weird old ZZT world, drag it into TZZ, poke around the boards, remix a room, add a modern object, and send a playable browser link to a friend.

That is the thing to chase.
