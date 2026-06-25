# Modern Editor

The TZZ editor should be the main product. It should feel like Mario Maker for tile worlds: fast, friendly, playful, and instantly testable.

## Editor goals

A creator should be able to:

- draw a room
- place objects
- add text
- connect rooms
- test instantly
- save locally
- export/share
- remix imported worlds

without reading documentation first.

## Core layout

```text
┌────────────────────────────────────────────────────────────┐
│ TZZ | New | Open | Save | Import ZZT | Play | Export       │
├───────────────┬──────────────────────────────┬─────────────┤
│ Tools         │                              │ Inspector   │
│ Tile Palette  │          Board Canvas         │ Properties  │
│ Object Palette│                              │ Script      │
│ Boards        │                              │ Warnings    │
└───────────────┴──────────────────────────────┴─────────────┘
```

## Tool modes

### Draw

- pencil brush
- rectangle fill
- line tool later
- eyedropper
- eraser

### Objects

- place player start
- sign
- key
- door
- passage
- enemy
- push block
- custom object

### Script

- edit selected object script
- syntax highlighting later
- diagnostics
- run validation

### Boards

- add board
- duplicate board
- rename board
- connect exits
- board graph view later

### Playtest

- play from start
- play from current board
- play from cursor/selected tile later
- reset runtime
- step tick in debug mode

## First object palette

```text
Player Start
Wall
Floor
Sign
Key
Door
Exit
Gem
Ammo
Enemy Chaser
Push Block
Custom Actor
```

Keep it small.

## Inspector

Inspector changes based on selection.

### Tile selection

- type
- glyph
- foreground color
- background color
- collision
- hazard setting

### Object selection

- name
- type
- position
- glyph
- colors
- solid/pushable
- script
- custom properties

### Imported legacy object

Show:

- TZZ object info
- source board index
- source stat index
- source element ID
- original ZZT-OOP code
- compatibility warnings
- convert-to-modern button later

## Undo/redo

All editor actions should be command-based.

```ts
export type EditorCommand = {
  label: string;
  apply(project: TzzProject): TzzProject;
  undo(project: TzzProject): TzzProject;
};
```

Start simple. Avoid storing huge full-project snapshots for every brush stroke if performance becomes a problem.

## Keyboard shortcuts

Suggested:

```text
P       Playtest
B       Brush
E       Eraser
O       Object tool
I       Eyedropper
Ctrl+Z  Undo
Ctrl+Y  Redo
Ctrl+S  Save locally
Space   Pan canvas while held
+/-     Zoom
```

## Board graph

Later, add a graph view:

```text
[start] --east--> [hall]
[hall] --north--> [boss]
```

This helps large worlds.

## Script editor

Start with a textarea. Upgrade to Monaco once scripting stabilizes.

Features later:

- syntax highlighting
- autocomplete
- command palette
- error underlines
- go to label
- find references

## Modern object templates

Creators should be able to add prebuilt behavior without scripting.

Examples:

```text
Door requires key
Sign says text
Enemy follows player
Button toggles wall group
Exit moves to board
Chest gives item
```

This is important for Mario Maker-like accessibility.

## Remix imported worlds

When an imported `.ZZT` world is opened in the editor:

- display compatibility badge
- show original object scripts
- allow terrain editing
- allow adding modern objects only if runtime supports hybrid mode
- warn before destructive conversion

Offer modes:

```text
Play Legacy
Edit Legacy Safely
Convert Board to Modern
Fork as Modern TZZ
```

Do not hide the complexity. Make it understandable.

## First editor milestone

The first editor should only need:

- draw wall/floor
- place sign/key/door/player
- object inspector
- playtest
- save/export/import

That is enough to prove the creation loop.
