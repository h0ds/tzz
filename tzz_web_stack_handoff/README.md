# TZZ Web Stack Handoff

TZZ is a browser-based ZZT-like world builder and player: **ZZT if Mario Maker had a baby**, with modern creation tools and a compatibility pipeline for old `.ZZT` files.

This handoff suite is written for agentic coding tools and human developers. It assumes a strict modern web stack with **no server-side rendering**, **no Next.js**, and no framework that quietly introduces SSR assumptions.

## Product promise

TZZ should let people:

1. Open the site.
2. Play a world instantly.
3. Create a world without installing anything.
4. Import old `.ZZT` files.
5. Edit/remix/publish/share with as little friction as possible.

## Stack rule

Use a static frontend application:

- Vite
- TypeScript
- React or Svelte running as a plain SPA
- Canvas 2D renderer
- Web Workers for `.ZZT` parsing/conversion
- IndexedDB for local projects
- JSON / zipped `.tzz` project format

Do not use:

- Next.js
- Nuxt
- Remix
- Astro SSR modes
- SvelteKit SSR
- server components
- server actions
- route loaders that depend on a server runtime
- SSR-first assumptions

The frontend can later talk to a backend API for community publishing, but the app itself remains a static SPA that can be deployed to GitHub Pages, Cloudflare Pages static mode, Netlify static mode, or any plain static host.

## Recommended first build

Build this vertical slice first:

```text
Open TZZ in browser
→ create a new project
→ draw walls/floors
→ place player/sign/key/door
→ press Play
→ save to IndexedDB
→ export .tzz.json
→ import .tzz.json
```

Then add:

```text
Drag old .ZZT file into browser
→ parse in Web Worker
→ render board list
→ show first board
→ inspect object scripts
→ generate import report
→ save as TZZ project with legacy runtime profile
```

## Folder index

- `docs/00_PRODUCT_VISION.md` — product identity and positioning.
- `docs/01_NON_NEGOTIABLES.md` — strict rules for stack, UX, and scope.
- `docs/02_MVP_SCOPE.md` — lean first release plan.
- `docs/03_WEB_STACK.md` — concrete frontend-only web stack.
- `docs/04_REPO_STRUCTURE.md` — monorepo layout.
- `docs/05_FRONTEND_ARCHITECTURE.md` — SPA architecture and state model.
- `docs/06_ENGINE_ARCHITECTURE.md` — runtime, ticks, boards, objects.
- `docs/07_WORLD_FORMAT.md` — `.tzz` project format.
- `docs/08_ZZT_CONVERTER.md` — old `.ZZT` import pipeline.
- `docs/09_LEGACY_RUNTIME_PROFILE.md` — ZZT compatibility rules.
- `docs/10_MODERN_EDITOR.md` — Mario Maker-like editor UX.
- `docs/11_SCRIPTING_SYSTEMS.md` — legacy ZZT-OOP and modern TZZ Script.
- `docs/12_LOCAL_FIRST_STORAGE.md` — IndexedDB, import/export, offline-first.
- `docs/13_COMMUNITY_CREATION.md` — publishing/remix/community without SSR.
- `docs/14_TESTING_COMPATIBILITY.md` — test plan for engine/converter.
- `docs/15_MILESTONES.md` — step-by-step delivery roadmap.
- `docs/16_RISKS_AND_DECISIONS.md` — important warnings and tradeoffs.
- `docs/17_NO_SSR_NO_NEXTJS_RULE.md` — hard architectural guardrail.
- `docs/18_ACCESSIBILITY_AND_INPUT.md` — keyboard, touch, controller, readability.
- `docs/99_REFERENCES.md` — reference links and source-of-truth docs.
- `prompts/AGENT_BUILD_PROMPT.md` — full implementation prompt for coding agents.
- `prompts/AGENT_ZZT_CONVERTER_PROMPT.md` — focused converter prompt.
- `prompts/AGENT_EDITOR_PROMPT.md` — focused editor prompt.
