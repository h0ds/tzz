# Milestones

This roadmap keeps TZZ from becoming too big too early.

## Milestone 1: Static SPA shell

Deliver:

- Vite + TypeScript.
- React UI shell.
- Canvas component.
- Basic layout.
- No SSR.

Acceptance:

- App builds to `dist/` static files.
- No Next.js or server framework.

## Milestone 2: Render a board

Deliver:

- TZZ board model.
- Terrain cells.
- Canvas renderer.
- Classic palette.
- Zoom.

Acceptance:

- A hardcoded board renders correctly.

## Milestone 3: Play a tiny world

Deliver:

- Player input.
- Wall collision.
- Sign text.
- Key pickup.
- Door open.
- Board transition.

Acceptance:

- Sample world is playable from start to end.

## Milestone 4: Build a tiny world

Deliver:

- Brush tool.
- Object placement.
- Object inspector.
- Board list.
- Playtest button.

Acceptance:

- User can create and play a world in the browser.

## Milestone 5: Save locally

Deliver:

- IndexedDB project storage.
- Autosave.
- Export `.tzz.json`.
- Import `.tzz.json`.

Acceptance:

- User can refresh and continue editing.
- User can share a project file.

## Milestone 6: ZZT visual importer

Deliver:

- `.ZZT` file picker/drop zone.
- Web Worker parser.
- Board list.
- Decoded board render.
- Object/script inspector.
- Import report.

Acceptance:

- User can inspect at least one real `.ZZT` file visually.

## Milestone 7: Legacy runtime subset

Deliver:

- ZZT-compatible runtime profile.
- Player movement.
- Basic terrain rules.
- Text boxes.
- Keys/doors.
- Basic object script commands.

Acceptance:

- Simple compatibility test worlds are playable.

## Milestone 8: Remix legacy project

Deliver:

- Imported `.ZZT` stored as TZZ project.
- Legacy metadata preserved.
- Editor can safely modify imported board.
- Export edited project.

Acceptance:

- Import old world, edit room, save as TZZ project, reload and play.

## Milestone 9: Static gallery

Deliver:

- Bundled example worlds.
- Gallery route.
- Play/edit/remix local copy.

Acceptance:

- TZZ feels like a creation platform without needing backend.

## Milestone 10: Public publishing API later

Deliver later:

- Accounts.
- Upload world.
- Tags.
- Thumbnails.
- Remix lineage.
- Moderation basics.

Acceptance:

- Still no SSR. SPA talks to API.

## Hard stop after Milestone 5

Before going deeper on compatibility, ask:

- Is the editor fun?
- Is the engine clean?
- Is save/export reliable?

If not, fix that first. Compatibility work will magnify bad architecture.
