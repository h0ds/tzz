# TZZ

**Build weird tile worlds in your browser.** Import old ZZT, remix it, and make something new.

TZZ is a static SPA: a browser-based ZZT-like world builder and player. No install, no server required.

## Stack

- Vite + TypeScript + React (SPA only — **no SSR, no Next.js**)
- Canvas 2D renderer with IBM VGA CP437 font
- Web Worker for `.ZZT` import
- IndexedDB for local projects
- JSON `.tzz.json` project format

## Quick start

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Commands

```bash
npm run dev      # Development server
npm run build    # Static production build
npm run preview  # Preview production build
npm test         # Run tests
```

## Controls

### Play mode (ZZT)
- **Arrow keys / WASD** — Move
- **Shift + Arrow / Shift + WASD** — Shoot (requires ammo)
- **F** — Shoot in last direction
- **T** — Light torch (dark boards only)
- **Space / Enter** — Interact / dismiss messages
- **Escape** — Return to menu
- Touch controls appear on smaller screens

### Editor
- **Left click** — Paint / place objects
- **Right click** — Erase
- **Ctrl+Z / Ctrl+Y** — Undo / Redo
- **Ctrl+S** — Save locally
- **P** — Playtest

## Import classic ZZT worlds

1. Extract `.ZZT` files from the `zzt_worlds_1991` collection into `zzt_worlds_1991/files/`
2. Use **Import .ZZT** from the title screen (or press **I**)
3. **Play** — runs under the full ZZT 3.2 engine with OOP VM
4. **Editor** — edit boards and export as `.tzz.json`

Run `npm test` to validate any `.ZZT` files in that folder against the parser.

## ZZT engine parity

Play mode supports a growing subset of ZZT 3.2 mechanics:

| Feature | Status |
|---------|--------|
| **Movement & collision** | Full (terrain, creatures, objects) |
| **OOP scripting** | Full (labels, `#go`, `#walk`, `#send`, `#bind`) |
| **Shooting & ammo** | ✓ Player + creature bullets with ricochet |
| **Passages** | ✓ Cross-board teleportation |
| **Transporters** | ✓ Directional pushers |
| **Pushers** | ✓ Cycle-based movement |
| **Duplicators** | ✓ Clone objects ahead |
| **Darkness & torches** | ✓ Limited visibility, torch consumption |
| **Board exits** | ✓ Edge transitions |
| **Creatures** | ✓ Lions/bears hunt; slime/shark wander |
| **Messages** | ✓ Board + scroll text |
| **Inventory** | ✓ Health, ammo, gems, keys, torches, score |

**Test coverage**: SUPERG1 (17 boards, 177 scripts) and SMILEY (29 boards, 743 scripts + 740+ counter-tile OOP objects) parse and play without crashes.

## Title screen keys

| Key | Action |
|-----|--------|
| P | Play |
| E | Board Editor |
| W | Worlds |
| I | Import .ZZT |
| N | New World |
| F | Faster game speed |
| S | Slower game speed |

- Mario Maker-style board editor with terrain brush, fill, eraser, object placement
- Save/load projects to IndexedDB
- Export/import `.tzz.json`
- Drag-and-drop `.ZZT` file import with board preview

## Deployment

`npm run build` outputs static files to `dist/`. Deploy to GitHub Pages, Cloudflare Pages, Netlify, or any static host.

Hash routing (`/#/`) is used for maximum static-host compatibility.
