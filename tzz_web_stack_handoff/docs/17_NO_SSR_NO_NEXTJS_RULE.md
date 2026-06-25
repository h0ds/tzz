# No SSR / No Next.js Rule

This is a strict architectural rule for TZZ.

## Rule

TZZ must be a static browser application.

No Next.js. No SSR. No server components. No route-level server runtime.

## Why

TZZ needs to be:

- low friction
- open-source friendly
- easy to run locally
- easy to deploy
- offline-capable
- easy to host on static platforms
- not tied to a specific backend

A static SPA can run almost anywhere.

## Allowed

```text
Vite
TypeScript
React SPA
Svelte SPA without SvelteKit
Canvas 2D
Web Workers
IndexedDB
static JSON gallery
client-side fetch to optional backend API
```

## Not allowed

```text
Next.js
Nuxt
Remix
SvelteKit SSR
Astro SSR
server actions
server components
edge rendering
request-time route loading
backend-required editor/player
```

## Backend API later

A backend API may be added later for:

- accounts
- publishing
- world search
- moderation
- comments
- analytics

But the app must remain a static SPA. The backend is an optional service, not the rendering engine.

Good:

```text
browser SPA → fetch('/api/worlds') → render client-side
```

Bad:

```text
server renders /world/:slug and hydrates React
```

## Deployment targets

The app should deploy to:

- GitHub Pages
- Cloudflare Pages static mode
- Netlify static mode
- any CDN/static file host
- local file server

## Routing rule

Use hash routing initially:

```text
/#/edit/local-id
/#/play/local-id
/#/import
```

This avoids server rewrite requirements.

## Package review checklist

Before adding a dependency, ask:

1. Does it require SSR?
2. Does it assume Node APIs in the browser?
3. Does it force a server runtime?
4. Does it make static hosting harder?
5. Can we solve this with browser APIs instead?

If yes to 1-4, reject it.

## Contributing note

Add this to `CONTRIBUTING.md` later:

```text
TZZ is intentionally a static SPA. Pull requests adding Next.js, SSR, server components, or server-rendered routes will be rejected. Backend APIs may be discussed separately, but the editor/player must remain browser-native and local-first.
```
