# Risks and Decisions

## Risk: Perfect compatibility becomes a swamp

Old ZZT worlds can rely on obscure behavior.

Mitigation:

- Target ZZT 3.2 first.
- Use runtime profiles.
- Build compatibility tests.
- Show import reports.
- Avoid claiming perfect support too early.

## Risk: Editor becomes too complex

A Mario Maker-like editor can balloon quickly.

Mitigation:

- Start with brush, object placement, inspector, playtest.
- Delay visual scripting.
- Delay mobile editor.
- Delay advanced tilesets.

## Risk: Community backend distracts from core loop

Publishing, accounts, moderation, and search can eat the project.

Mitigation:

- Local-first MVP.
- File export/import.
- Static gallery before public uploads.
- API later, no SSR.

## Risk: Modern and legacy systems fight each other

If old ZZT quirks are baked into every object, modern TZZ becomes messy.

Mitigation:

- Use runtime profiles.
- Keep `compat-zzt` isolated.
- Preserve raw legacy metadata.
- Convert only at boundaries.

## Risk: React component logic sprawl

Game/editor logic inside UI components will make testing hard.

Mitigation:

- Framework-agnostic engine.
- Framework-agnostic renderer.
- React only for UI shell.
- Tests run without React.

## Risk: Bad file parsing crashes the app

Old or corrupt `.ZZT` files may be malformed.

Mitigation:

- Parse in Web Worker.
- Validate lengths and offsets.
- Return friendly errors.
- Fuzz parser later.

## Decision: Use Canvas 2D first

TZZ is grid-based. Canvas 2D is enough for MVP and simpler than WebGL.

Switch only if performance demands it.

## Decision: Use `.tzz.json` first

A simple JSON format is easier to debug.

Add zipped `.tzz` later for larger projects/assets.

## Decision: Use TypeScript everywhere

The converter and engine need strong types to avoid compatibility bugs.

## Decision: Local-first before online publishing

The tool must be useful even without a platform.

## Decision: Friendly modern scripting

New creators should not be forced to learn ZZT-OOP.

Keep ZZT-OOP for legacy support.

## Decision: Import report is a first-class feature

Compatibility will be imperfect early. Honest reporting is better than hidden failure.

## Anti-decisions

Do not:

- use Next.js
- use SSR
- start with multiplayer
- start with marketplace
- start with full Super ZZT support
- start with perfect ZZT runtime
- start with visual scripting
- make account login mandatory
