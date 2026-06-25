# Agent Prompt: TZZ Editor

You are implementing the modern TZZ editor. The editor should feel like Mario Maker for ZZT-style tile worlds.

## Hard rule

This is a static browser SPA. No Next.js. No SSR. No server components.

## Goal

Build a simple local-first editor:

```text
Draw terrain → place objects → edit properties → playtest → save/export/import
```

## Required editor features

- Board canvas.
- Tile palette.
- Object palette.
- Brush tool.
- Eraser.
- Object placement tool.
- Object selection.
- Inspector panel.
- Board list.
- Add board.
- Rename board.
- Playtest button.
- Undo/redo.

## First object types

```text
player-start
sign
key
door
exit
enemy-basic
push-block
```

## UX rules

- Creator should make a tiny world in under five minutes.
- Do not require scripting for common objects.
- Keep panels simple.
- Always offer Playtest.
- Always show save status.

## Architecture rules

- UI dispatches editor commands.
- Editor commands update project state.
- Engine runs a copy/snapshot for playtest.
- Renderer draws snapshots.
- React components do not contain collision or engine rules.

## Definition of done

- User can create a room with walls.
- User can place player, sign, key, and door.
- User can press Play and complete the tiny room.
- User can undo/redo edits.
- User can save/export/import.
```
