# Repo Structure

Start simple, then grow into packages. The architecture should make it clear that the engine is independent from the UI framework.

## Early structure

Use this for the first vertical slice:

```text
tzz/
  index.html
  package.json
  tsconfig.json
  vite.config.ts
  src/
    app/
      App.tsx
      routes.ts
    engine/
      Engine.ts
      Board.ts
      Objects.ts
      RuntimeProfile.ts
    renderer/
      CanvasRenderer.ts
      GlyphAtlas.ts
      Palette.ts
    editor/
      editorStore.ts
      tools/
        brushTool.ts
        objectTool.ts
        fillTool.ts
    format/
      tzzProject.ts
      validation.ts
    compat-zzt/
      worker.ts
      parser.ts
      importReport.ts
    storage/
      localProjectStore.ts
    ui/
      Toolbar.tsx
      BoardCanvas.tsx
      Inspector.tsx
      PalettePanel.tsx
      BoardList.tsx
```

This is easier than starting with a full monorepo before the engine exists.

## Mature structure

After the vertical slice works, split into packages:

```text
tzz/
  apps/
    web/
      src/
        app/
        ui/
        routes/
        workers/
      index.html
      vite.config.ts

  packages/
    engine/
      src/
        tick.ts
        board.ts
        object.ts
        runtimeProfile.ts
        collision.ts
        input.ts

    renderer-canvas/
      src/
        canvasRenderer.ts
        glyphAtlas.ts
        palette.ts
        thumbnails.ts

    world-format/
      src/
        schema.ts
        migrations.ts
        projectIO.ts
        validation.ts

    editor-core/
      src/
        editorState.ts
        commands.ts
        undoRedo.ts
        tools.ts
        selection.ts

    script-modern/
      src/
        parser.ts
        interpreter.ts
        diagnostics.ts

    compat-zzt/
      src/
        binaryReader.ts
        zztParser.ts
        boardDecoder.ts
        zztOopParser.ts
        importMapper.ts
        legacyRuntime.ts
        importReport.ts

    test-worlds/
      zzt/
      tzz/

  docs/
    architecture.md
    zzt-compatibility.md
    world-format.md
```

## Package responsibilities

### `engine`

Owns runtime simulation:

- tick loop
- board state
- object state
- movement
- collision
- input commands
- runtime profiles

No React imports allowed.

### `renderer-canvas`

Owns drawing:

- board rendering
- glyph atlas
- palettes
- cursor highlights
- selection overlay
- board thumbnails

No editor business logic.

### `world-format`

Owns project shape:

- TypeScript types
- Zod schemas
- migrations
- import/export
- validation errors

### `editor-core`

Owns editing behavior:

- undo/redo
- tools
- selections
- commands
- dirty state
- editor-only metadata

### `script-modern`

Owns the new friendly TZZ Script.

### `compat-zzt`

Owns all old ZZT weirdness:

- binary parsing
- old board decoding
- ZZT-OOP parsing
- stat element mapping
- compatibility report
- legacy runtime profile

The rest of the app should not need to understand raw `.ZZT` bytes.

## App responsibilities

The app wires everything together:

- top-level UI
- routing
- file picker / drag-drop
- local project list
- error boundaries
- settings
- keyboard shortcuts

## Naming convention

Use `TzzProject`, `TzzBoard`, `TzzObject` for modern internal types.

Use `ZztWorld`, `ZztBoard`, `ZztStatElement` for raw legacy parsed structures.

Use `ImportedZztProject` or `CompatProject` only at the mapping boundary.

## Architectural smell list

Bad signs:

- React components contain collision rules.
- `.ZZT` parser directly mutates editor state.
- Modern engine has random `if (zztMode)` branches everywhere.
- Importer discards raw legacy data.
- World format has no version field.
- Rendering and simulation are tied together.
- Undo/redo stores whole projects every action without thought.

Good signs:

- A test can run the engine without the browser UI.
- A test can parse `.ZZT` in Node or browser worker.
- Renderer can draw from a read-only board snapshot.
- Runtime profile controls legacy behavior.
- Import report is generated independently from UI.
