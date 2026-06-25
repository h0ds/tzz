# Engine Architecture

TZZ should use a deterministic tile engine. It should feel chunky, predictable, and toy-like.

## Core model

```ts
export type TzzProject = {
  version: number;
  title: string;
  runtimeProfile: RuntimeProfileId;
  startBoardId: string;
  boards: Record<string, TzzBoard>;
  assets: TzzAssets;
  metadata: ProjectMetadata;
};

export type TzzBoard = {
  id: string;
  name: string;
  width: number;
  height: number;
  terrain: TerrainCell[];
  objects: TzzObject[];
  exits: BoardExits;
};

export type TzzObject = {
  id: string;
  type: string;
  x: number;
  y: number;
  glyph: string;
  color: string;
  solid: boolean;
  script?: string;
  state?: Record<string, unknown>;
  compat?: Record<string, unknown>;
};
```

## Terrain vs objects

Separate static terrain from active objects.

Terrain examples:

- floor
- wall
- water
- lava
- forest
- fake wall
- breakable wall

Object examples:

- player
- sign
- scroll
- door
- key
- enemy
- bullet
- duplicator
- transporter
- push block
- custom actor

This separation helps the editor, renderer, and runtime stay clear.

## Tick loop

Use a fixed tick loop.

```text
collect input
→ convert to player command
→ apply player command
→ process object scripts/cycles
→ resolve movement/collision
→ resolve projectiles
→ process board transitions
→ emit events
→ render snapshot
```

Do not make the simulation depend on frame rate.

## Runtime profiles

A runtime profile controls rules:

```ts
export type RuntimeProfile = {
  id: 'tzz-modern' | 'zzt-3.2-compatible';
  boardWidth: number | 'variable';
  boardHeight: number | 'variable';
  tickRate: number;
  objectOrder: 'modern' | 'zzt-stat-order';
  scriptLanguage: 'tzz-script' | 'zzt-oop';
  palette: 'tzz-default' | 'zzt-classic';
  compatibilityFlags: Record<string, boolean>;
};
```

Use profiles instead of scattering legacy branches across the engine.

## Board snapshots

Rendering should use immutable or read-only snapshots.

```ts
export type BoardSnapshot = {
  boardId: string;
  width: number;
  height: number;
  terrain: readonly TerrainCell[];
  objects: readonly RenderableObject[];
  ui: RuntimeHudState;
};
```

Renderer should not mutate simulation.

## Events

Use event records for communication between simulation and UI:

```ts
export type RuntimeEvent =
  | { type: 'message'; text: string; speaker?: string }
  | { type: 'sound'; id: string }
  | { type: 'board-transition'; toBoardId: string }
  | { type: 'inventory-changed' }
  | { type: 'game-over' }
  | { type: 'win' };
```

## Collision

Collision should be grid-based.

Terrain and objects expose collision properties:

```ts
export type CollisionInfo = {
  solid: boolean;
  pushable?: boolean;
  hazard?: boolean;
  enterAction?: string;
};
```

For legacy ZZT profile, collision may be handled through a compatibility rule table.

## Object behavior

Modern objects can be implemented with built-in behavior plus script hooks:

```text
on create
on tick
on touch
on use
on shot
on message
```

Legacy ZZT objects use ZZT-OOP behavior through the legacy interpreter.

## Deterministic randomness

Use a seeded RNG for runtime profiles. This helps tests and old-world compatibility.

```ts
export interface RandomSource {
  next(): number;
  int(maxExclusive: number): number;
}
```

## Save state

Separate project data from runtime save data.

```ts
export type TzzSaveState = {
  projectId: string;
  boardId: string;
  inventory: InventoryState;
  flags: Record<string, boolean>;
  boardRuntimeStates: Record<string, BoardRuntimeState>;
};
```

For old ZZT imports, runtime save behavior can be added later.

## First engine slice

Implement only:

- terrain draw
- player movement
- wall collision
- sign interaction
- key pickup
- door open
- board transition

Everything else is later.
