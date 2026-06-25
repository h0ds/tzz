# TZZ World Format

TZZ needs its own modern world format. Old `.ZZT` files should be imported into this format while preserving legacy metadata.

## Format goals

The format should be:

- versioned
- human-readable during early development
- easy to validate
- easy to migrate
- able to preserve old ZZT data
- usable offline
- exportable as a single file

## Early format

Start with `.tzz.json`.

Example:

```json
{
  "format": "tzz-project",
  "version": 1,
  "title": "Demo World",
  "runtimeProfile": "tzz-modern",
  "startBoardId": "start",
  "metadata": {
    "author": "",
    "description": "",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z"
  },
  "boards": {
    "start": {
      "id": "start",
      "name": "Start",
      "width": 60,
      "height": 25,
      "terrain": [],
      "objects": [],
      "exits": {}
    }
  },
  "assets": {
    "palettes": {},
    "tilesets": {},
    "sounds": {}
  }
}
```

## Later zipped format

Later, create `.tzz` as a zip file:

```text
world.tzz
  project.json
  boards/
    start.json
    cave.json
  assets/
    tilesets/default.png
  compat/
    original.zzt
    import-report.json
```

Use zipped format when projects become too big for one JSON file.

## Board format

```ts
export type TzzBoard = {
  id: string;
  name: string;
  width: number;
  height: number;
  terrain: TerrainCell[];
  objects: TzzObject[];
  exits: Partial<Record<'north' | 'south' | 'east' | 'west', string>>;
  metadata?: Record<string, unknown>;
};
```

## Terrain cells

Use a flat array of length `width * height`.

```ts
export type TerrainCell = {
  type: string;
  glyph?: string;
  fg?: string;
  bg?: string;
  variant?: string;
};
```

Index helper:

```ts
const index = y * width + x;
```

## Object format

```ts
export type TzzObject = {
  id: string;
  type: string;
  x: number;
  y: number;
  glyph: string;
  fg: string;
  bg?: string;
  solid?: boolean;
  pushable?: boolean;
  script?: ScriptBlock;
  properties?: Record<string, unknown>;
  compat?: CompatMetadata;
};
```

## Script block

```ts
export type ScriptBlock = {
  language: 'tzz-script' | 'zzt-oop';
  source: string;
};
```

## Compatibility metadata

Imported old worlds should preserve original information:

```ts
export type CompatMetadata = {
  sourceFormat?: 'zzt';
  sourceBoardIndex?: number;
  sourceStatIndex?: number;
  sourceElementId?: number;
  raw?: Record<string, unknown>;
};
```

At project level:

```ts
export type ImportMetadata = {
  sourceFormat: 'zzt';
  sourceFileName: string;
  importedAt: string;
  originalFileHash?: string;
  runtimeProfile: 'zzt-3.2-compatible';
  importReportId: string;
};
```

## IDs

Use stable string IDs for modern TZZ.

Suggested pattern:

```text
board_start
obj_01J...
```

For imported ZZT boards, generate IDs like:

```text
zzt_board_000
zzt_board_001
```

## Validation

Use schema validation at every boundary:

- import
- project open
- project save
- project publish
- migration

Validation errors should be human-readable.

## Migration

Every project has a `version`.

If format changes:

```ts
migrateProject(project): TzzProject
```

Never silently discard fields. Unknown fields can be preserved under `metadata` or `compat` when safe.

## File extension choices

Early:

```text
.tzz.json
```

Later:

```text
.tzz
```

Do not use `.zzt` for modern projects. Keep `.zzt` reserved for classic ZZT files.
