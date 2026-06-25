# MVP Scope

The MVP must prove two things:

1. New worlds are fun to create in the browser.
2. Old `.ZZT` files can be imported into the TZZ ecosystem.

Do not attempt full community publishing or perfect legacy compatibility in the first build.

## MVP 0: Static app foundation

Deliver:

- Vite + TypeScript app.
- SPA routing with hash routes or browser routes compatible with static hosting.
- Canvas surface.
- Basic layout: sidebar, canvas, inspector, top toolbar.
- Project store in memory.
- Save/load to IndexedDB.

Definition of done:

- App runs locally with `npm run dev`.
- App builds with `npm run build` into static assets.
- No SSR dependency exists.

## MVP 1: Native TZZ toy engine

Deliver:

- One board.
- Grid movement.
- Wall collision.
- Player object.
- Sign object.
- Key object.
- Door object.
- Board transition object.
- Simple win/end marker.

Definition of done:

- A sample world can be played from start to finish.
- The player can read a sign, pick up a key, open a door, and move to another board.

## MVP 2: Modern editor

Deliver:

- Tile brush.
- Rectangle fill.
- Eraser.
- Object placement.
- Object inspector.
- Board list.
- Add/delete/rename board.
- Undo/redo for editor actions.
- Playtest from current board.

Definition of done:

- A creator can make a tiny playable world without editing JSON.

## MVP 3: Local-first project files

Deliver:

- Save project to IndexedDB.
- Export `.tzz.json`.
- Import `.tzz.json`.
- Autosave draft.
- Project validation.

Definition of done:

- A project survives browser refresh.
- A project can be shared as a file.

## MVP 4: `.ZZT` visual importer

Deliver:

- Drag/drop `.ZZT` file.
- Parse file in Web Worker.
- Extract world title and board list.
- Decode board tile data.
- Render imported boards visually.
- Extract object/scroll source text where available.
- Generate import report.

Definition of done:

- An old `.ZZT` file can be opened and inspected in TZZ.
- At least the first board renders accurately enough to recognize it.

## MVP 5: Early legacy play

Deliver enough legacy runtime behavior to play simple old worlds:

- Player movement.
- Basic collision.
- Board transitions.
- Text boxes.
- Keys/doors.
- Gems/ammo/health counters.
- Simple `#say`, labels, touch events, and movement commands.

Definition of done:

- A deliberately small compatibility test `.ZZT` world is playable in browser.

## MVP 6: Remix bridge

Deliver:

- Imported `.ZZT` becomes a TZZ project.
- Original `.ZZT` metadata is preserved.
- User can edit a board.
- User can save/export as `.tzz.json`.
- Imported world shows compatibility warnings.

Definition of done:

- User can import, edit, save, reload, and play a legacy-derived project.

## Explicitly out of MVP

- Public accounts.
- Comments.
- Likes.
- Real-time multiplayer.
- Real-time collaboration.
- Asset marketplace.
- Full ZZT 3.2 behavioral parity.
- Super ZZT compatibility.
- Mobile-first editor.
- Visual scripting.
- AI generation.
- Next.js or any SSR.

## Recommended alpha slogan

> Build weird tile worlds in your browser. Import old ZZT, remix it, and make something new.
