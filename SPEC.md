# Cook Skill Bench

## Concept & Target User
Home cooks who bookmark recipes but never develop repeatable technique mastery. The app replaces passive collection with a personal technique graph, scheduled timed drills, and structured practice logging. Users receive measurable progress through mastery scores, session history, and visual trends instead of forgotten bookmarks. Target users practice 2–4 times per week in short focused sessions.

## Feature Set
- **Dashboard**: Overview with current mastery average, streak counter, next scheduled drill, and progress line chart (last 30 days).
- **Techniques**: Browseable graph view and list view of all techniques. Each shows name, category, current mastery (0–100), prerequisites, and quick-start drill button. Ability to add custom techniques and mark prerequisites.
- **Drills**: Scheduler to create timed practice sessions (select technique, duration 5–30 min). Active drill screen with live countdown timer, real-time note capture, and post-drill rating (1–5) plus freeform notes.
- **Logbook**: Chronological list of all completed sessions with filters by technique and date range. Each entry expandable to show notes, rating, and duration.
- **Progress**: Detailed charts (mastery trend per technique, session frequency heatmap) and exportable session CSV.

All features work offline after initial load. Data survives full browser restart and tab close.

## Tech Stack
- Vite + React 18 + TypeScript
- React Router v6 (hash routing for static hosting)
- Zustand for global state
- Dexie.js (IndexedDB wrapper) for all persistent data
- Recharts for charts
- date-fns for time handling
- lucide-react for icons
- Tailwind CSS + shadcn/ui primitives (cards, buttons, dialogs, progress)
- localStorage only for UI preferences (theme, last view)

## Architecture & File Structure
```
src/
├── main.tsx
├── App.tsx                 // Router + layout shell
├── components/
│   ├── Layout.tsx          // Sidebar nav + header
│   ├── Timer.tsx           // Reusable countdown component
│   ├── TechniqueCard.tsx
│   ├── MasteryChart.tsx
│   └── SessionLogItem.tsx
├── views/
│   ├── Dashboard.tsx
│   ├── Techniques.tsx
│   ├── Drills.tsx
│   ├── Logbook.tsx
│   └── Progress.tsx
├── store/
│   └── useSkillStore.ts    // Zustand store + Dexie sync
├── db/
│   └── dexie.ts            // Dexie schema and seed
├── types/
│   └── index.ts
├── lib/
│   └── utils.ts
└── vite-env.d.ts
```

## Data Model & Persistence
Entities (IndexedDB via Dexie):
- `techniques`: `{ id: string, name: string, category: string, mastery: number, prerequisites: string[], createdAt: number }`
- `sessions`: `{ id: string, techniqueId: string, durationMin: number, rating: number, notes: string, startedAt: number, completedAt: number }`

Dexie schema version 1 with indexes on `techniqueId` and `completedAt`. On first load, seed 12 core techniques (Knife Skills, Sauté, Emulsion, etc.) with 2–3 prerequisite edges. Mastery calculated as average of last 5 session ratings (capped at 100). All writes go through Zustand actions that also update Dexie. Settings (last active view, timer sound preference) stored in localStorage.

## UX & Visual Direction
Warm, calm kitchen palette: `#F8F1E9` (cream), `#2C2522` (deep brown), `#E07A5F` (terracotta accent), `#81B29A` (sage green). Inter font, 16px base. Dense but breathable card layout with 8px grid. Sidebar navigation (Dashboard, Techniques, Drills, Logbook, Progress). Active drill uses full-screen modal with large timer and always-visible note textarea. Empty states show illustrated prompts and one-click seed data restore. Subtle scale and fade transitions only on state changes. Mobile-first responsive (sidebar collapses to bottom nav on <768px).

## Build & Run
Vite config:
```ts
build: { outDir: 'out', emptyOutDir: true },
base: './'
```
npm scripts:
- `dev`: `vite`
- `build`: `vite build`
- `preview`: `vite preview --outDir out`

All assets use relative paths. No external API calls.

## Acceptance Criteria
- Adding a technique updates the graph and list immediately; mastery starts at 0.
- Scheduling and completing a drill creates a session record, updates technique mastery, and shows in Logbook and Dashboard.
- Active timer runs accurately in background tab; notes typed during countdown persist on completion.
- All data remains after hard refresh and browser restart (verified via Dexie inspection).
- Charts render correctly with real session data and update live after new sessions.
- CSV export from Progress view contains all session fields.
- Navigation between all five views works via sidebar; URL reflects current view.
- Seeded data loads on first run and can be reset from settings.