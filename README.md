# Cook Skill Bench

Offline-first culinary technique practice app for home cooks. Track mastery, run timed drills, log sessions, and follow a technique dependency graph — all in the browser (IndexedDB).

**Live:** [cookskillbench.netlify.app](https://cookskillbench.netlify.app/)

## Stack

- Vite + React 19 + TypeScript
- React Router (hash routing for static hosting)
- Zustand + Dexie (IndexedDB)
- Recharts, Tailwind CSS v4, lucide-react

## Develop

```bash
npm install
npm run dev
```

## Build (static → `out/`)

```bash
npm run build
```

Output: `out/index.html` with relative asset paths (`base: './'`).

## Test

```bash
npm test
```

## Netlify

Connect this repo and use:

| Setting | Value |
|---------|--------|
| Build command | `npm run build` |
| Publish directory | `out` |

`netlify.toml` in the repo root configures this automatically.

## Features

- Dashboard: mastery average, streak, recommendations, capstone unlocks
- Techniques: list + prerequisite graph, WebP posters + video guides
- Drills: timed / untimed practice with live notes (survives reload)
- Logbook: filterable session history
- Progress: charts, heatmap, CSV export, dark kitchen theme, data reset
