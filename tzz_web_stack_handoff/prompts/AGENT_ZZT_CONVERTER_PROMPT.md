# Agent Prompt: ZZT Converter

You are implementing the `.ZZT` import/conversion layer for TZZ.

TZZ is a static browser SPA. The converter must run in the browser, preferably inside a Web Worker. Do not use Node-only APIs for browser import.

## Goal

Implement visual import first:

```text
.ZZT file → parse → board list → decoded board tiles → object/script inspector → TZZ project → import report
```

Do not attempt full ZZT runtime compatibility in this task.

## Required modules

```text
compat-zzt/binaryReader.ts
compat-zzt/zztParser.ts
compat-zzt/boardDecoder.ts
compat-zzt/importMapper.ts
compat-zzt/importReport.ts
compat-zzt/worker.ts
```

## Rules

- Verify exact byte offsets against ZZT file format documentation.
- Use DataView/Uint8Array.
- Validate all lengths.
- Never block the UI thread.
- Preserve raw legacy metadata where possible.
- Generate warnings instead of silently ignoring unknown features.
- Return friendly parse errors with context.

## Output model

Return:

```ts
{
  project: TzzProject,
  report: ZztImportReport
}
```

The project should use:

```text
runtimeProfile: "zzt-3.2-compatible"
```

## First acceptance test

Given a valid `.ZZT` fixture:

- parser returns world title
- parser returns board count
- first board decodes to exactly 1500 cells
- TZZ project validates
- import report shows summary
- UI can render the imported board

## Do not

- implement all ZZT-OOP commands yet
- discard original object code
- flatten legacy metadata without preserving source mapping
- add SSR/server dependencies
```
