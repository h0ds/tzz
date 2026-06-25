# ZZT Converter

The `.ZZT` converter is one of TZZ's defining features. It should import old ZZT worlds into the modern TZZ project format while preserving enough legacy data to run them under a compatibility profile.

## Principle

Do not treat conversion as a destructive flattening process.

Treat it as:

```text
parse → preserve → map → report → run/edit
```

## Import pipeline

```text
File input
→ read ArrayBuffer
→ send to Web Worker
→ binary parser
→ raw ZZT world model
→ board decoder
→ status element decoder
→ ZZT-OOP source extraction
→ TZZ mapping
→ import report
→ TZZ project with zzt-3.2-compatible profile
```

## Worker boundary

The main thread sends:

```ts
{
  type: 'import-zzt',
  fileName: string,
  buffer: ArrayBuffer
}
```

The worker returns:

```ts
{
  type: 'import-complete',
  project: TzzProject,
  report: ZztImportReport
}
```

For progress:

```ts
{
  type: 'import-progress',
  step: 'reading-header' | 'decoding-boards' | 'mapping-objects',
  current?: number,
  total?: number
}
```

## Raw ZZT model

Keep a raw parsed model before mapping to TZZ:

```ts
export type ZztWorld = {
  title: string;
  boardCount: number;
  boards: ZztBoard[];
  globals: ZztGlobalState;
  rawBytesHash?: string;
};

export type ZztBoard = {
  index: number;
  name: string;
  width: 60;
  height: 25;
  tiles: ZztTile[];
  stats: ZztStatElement[];
  properties: Record<string, unknown>;
};

export type ZztTile = {
  elementId: number;
  color: number;
};

export type ZztStatElement = {
  index: number;
  x: number;
  y: number;
  stepX: number;
  stepY: number;
  cycle: number;
  p1: number;
  p2: number;
  p3: number;
  follower: number;
  leader: number;
  underTile: ZztTile;
  code?: string;
  raw: Record<string, unknown>;
};
```

Verify exact field offsets against the ZZT file format documentation and test worlds. Do not rely on memory for byte-level parsing.

## Board tile decoding

ZZT board tiles are compressed. Implement decoding from the documented board format into a fixed 60x25 tile array.

Output must always validate:

```text
60 * 25 = 1500 cells
```

If decoding does not produce exactly 1500 cells, the import should fail with a byte offset and context.

## Mapping to TZZ

Create a TZZ project like:

```ts
const project: TzzProject = {
  format: 'tzz-project',
  version: 1,
  title: zztWorld.title,
  runtimeProfile: 'zzt-3.2-compatible',
  startBoardId: 'zzt_board_000',
  boards: mapBoards(zztWorld.boards),
  assets: defaultZztAssets(),
  metadata: { ... },
  import: { sourceFormat: 'zzt', ... }
};
```

## Preserve source mapping

For each imported object:

```ts
compat: {
  sourceFormat: 'zzt',
  sourceBoardIndex: 4,
  sourceStatIndex: 12,
  sourceElementId: 36,
  raw: {
    cycle: 1,
    p1: 0,
    p2: 0,
    p3: 0,
    follower: 0,
    leader: 0
  }
}
```

This is vital for debugging and future compatibility.

## Import report

Generate a structured report:

```ts
export type ZztImportReport = {
  sourceFileName: string;
  importedAt: string;
  worldTitle: string;
  boardCount: number;
  objectCount: number;
  scriptCount: number;
  warnings: ImportWarning[];
  unsupported: UnsupportedFeature[];
  compatibilityEstimate: 'excellent' | 'good' | 'partial' | 'broken';
};
```

Warning examples:

```text
Unsupported command found.
Object has unusual cycle value.
Board has maxed-out stat elements.
Script label could not be parsed.
Board transition uses legacy behavior not implemented yet.
```

## Converter UI

The import screen should show:

```text
Drop .ZZT file here
↓
Import progress
↓
World summary
↓
Board preview grid
↓
Warnings
↓
Open in editor / Play legacy / Export .tzz
```

## Compatibility levels

Do not claim perfect support early.

Use badges:

```text
Visual import: supported
Legacy play: partial
Script compatibility: partial
Modern remix: supported with warnings
```

## Tests

Build tiny test `.ZZT` files or fixtures for:

- empty world
- one sign
- multiple boards
- doors/keys
- scroll text
- simple object script
- bullets
- passages
- edge board exits
- unusual stat element values

The converter is only trustworthy if tests protect it.

## First converter milestone

First goal:

```text
Upload .ZZT → parse → list boards → render first board → show object scripts
```

Do not start by implementing every ZZT-OOP command.
