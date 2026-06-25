# Legacy Runtime Profile

Old `.ZZT` worlds need a compatibility runtime profile. This lets TZZ run legacy content without making the modern engine ugly.

## Runtime profile ID

```text
zzt-3.2-compatible
```

Target this first. Do not target Super ZZT in the first compatibility pass.

## Why profile-based compatibility matters

Old ZZT content can depend on quirks:

- fixed board size
- status element order
- object cycles
- legacy collision behavior
- ZZT-OOP parsing oddities
- global counters and flags
- text box behavior
- palette and blinking conventions

If these rules leak everywhere, the modern engine becomes hard to improve.

Profiles let TZZ say:

```text
This imported world runs under old rules.
This native TZZ world runs under modern rules.
```

## Profile configuration

```ts
export const Zzt32Profile: RuntimeProfile = {
  id: 'zzt-3.2-compatible',
  boardWidth: 60,
  boardHeight: 25,
  tickRate: 10,
  objectOrder: 'zzt-stat-order',
  scriptLanguage: 'zzt-oop',
  palette: 'zzt-classic',
  compatibilityFlags: {
    zztTextBoxes: true,
    zztInventory: true,
    zztBoardExits: true,
    zztObjectCycles: true,
    zztStatUnderTiles: true
  }
};
```

Tick rate should be validated against behavior references. Use the profile field so it can be adjusted without rewriting the engine.

## Required legacy systems

### Board rules

- Fixed 60x25 playable board.
- Board exits.
- Board-level messages/properties.
- Original title screen behavior later.

### Player counters

Support:

- health
- ammo
- gems
- torches
- score
- keys
- time/torch counters later
- flags

### Element behavior

Implement in priority order:

1. Empty/floor/wall/normal terrain.
2. Player.
3. Scroll/text.
4. Object.
5. Key/door.
6. Passage.
7. Ammo/gem/health pickups.
8. Breakable/fake/invisible walls.
9. Water/forest/lava/slime.
10. Bullets/stars.
11. Common enemies.
12. Sliders/pushers/conveyors.
13. Duplicators/transporters.
14. Edge cases.

### ZZT-OOP

Implement enough first:

```text
#end
#say
#go
#walk
#try
#shoot
#give
#take
#set
#clear
#if
#send
#zap
#restore
#change
```

Add more only when test worlds need them.

## Script handling

Legacy objects should keep their original source:

```ts
script: {
  language: 'zzt-oop',
  source: originalCode
}
```

The old interpreter should understand labels and messages.

Do not convert everything to modern TZZ Script automatically.

## Object cycle order

This is one of the most important compatibility details.

In legacy mode, process active entities using a ZZT-like stat order. Imported objects must preserve `sourceStatIndex`.

Modern TZZ worlds can use a cleaner object order.

## Compatibility report integration

Runtime should emit warnings when it hits unimplemented behavior:

```text
Unsupported ZZT-OOP command: #BECOME
Unsupported element behavior: duplicator
Timing approximation: cycle value ignored
```

These should be attached to the project report and shown in debug UI.

## Debug tools

Legacy mode should include optional debug overlays:

- show stat index
- show element ID
- show under-tile
- show cycle value
- show current script label
- show object messages
- pause/step tick

These will massively speed compatibility work.

## Compatibility philosophy

Do not promise perfect compatibility too early.

Use clear labels:

```text
Visual Import
Playable Partial
High Compatibility
Known Broken
```

Users forgive partial compatibility when the tool is honest and improving.
