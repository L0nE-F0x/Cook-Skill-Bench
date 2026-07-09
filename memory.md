# Cook Skill Bench - Project Memory

This file preserves the architecture, state, and development guidelines for **Cook Skill Bench**—an offline-first React + TypeScript culinary training web app.

---

## 🛠️ Technical Stack & Configuration

- **Frontend Core**: React 19, TypeScript, Vite, React Router DOM (HashRouter for subpath compatibility).
- **Styling**: Tailwind CSS v4 (configured via `@theme` in `src/index.css` rather than `tailwind.config.js`).
- **Database (Offline Storage)**: Dexie.js (IndexedDB) storing 12 default techniques, practice sessions, and user preferences.
- **Audio Synthesis**: Web Audio API (circular timer synthesizes sine-wave chimes locally on completion; no external MP3 dependency).
- **Icons**: Lucide React.
- **Charts**: Recharts (for Dashboard and Progress views).

---

## 🗃️ IndexedDB Schemas (`src/db/dexie.ts`)

- **`techniques`**: `id, name, category, mastery, createdAt, description, instructions, focusPoints, image, video`
- **`sessions`**: `id, techniqueId, durationMin, rating, notes, startedAt, completedAt`
- **Automatic Migration**: The store loader in `src/store/useSkillStore.ts` checks if user databases lack instructions, images, or video reference columns and performs an in-place migration, preserving existing logs.

---

## 🎥 Visual Video Player & Fallbacks (`src/components/CinematicPlayer.tsx`)

- **HTML5 Video Playback**: Plays standard video files (`.mp4` / `.webm`) from the public space.
- **Error Fallback**: If a video is missing or fails to load, it falls back to a Ken-Burns style pan-and-zoom animation on the technique's static illustration.
- **Scrubbing**: The progress seek bar allows clicking to seek and scrub time positions.
- **Timed Subtitles**: The player partitions the video timeline duration evenly across the technique's `instructions` array, displaying the active step as a floating subtitle text overlay.

---

## 📁 Key File Map

- [src/db/dexie.ts](file:///c:/Users/Temple%20Lodge/Desktop/ApexForge/Vibe%20Forge/workspace/cook-skill-bench/src/db/dexie.ts) - Default techniques seed and Dexie DB configuration.
- [src/store/useSkillStore.ts](file:///c:/Users/Temple%20Lodge/Desktop/ApexForge/Vibe%20Forge/workspace/cook-skill-bench/src/store/useSkillStore.ts) - Zustand state container and DB migration logic.
- [src/components/CinematicPlayer.tsx](file:///c:/Users/Temple%20Lodge/Desktop/ApexForge/Vibe%20Forge/workspace/cook-skill-bench/src/components/CinematicPlayer.tsx) - Interactive HTML5 video and Ken-Burns media player with timed subtitles.
- [src/views/Techniques.tsx](file:///c:/Users/Temple%20Lodge/Desktop/ApexForge/Vibe%20Forge/workspace/cook-skill-bench/src/views/Techniques.tsx) - SVG dependency graph, detail panel drawer, custom technique creator, and video overlay modal.
- [src/views/Drills.tsx](file:///c:/Users/Temple%20Lodge/Desktop/ApexForge/Vibe%20Forge/workspace/cook-skill-bench/src/views/Drills.tsx) - Active fullscreen timer, checkable goal checklist, live journal, and post-session rating submission.
- [src/views/Progress.tsx](file:///c:/Users/Temple%20Lodge/Desktop/ApexForge/Vibe%20Forge/workspace/cook-skill-bench/src/views/Progress.tsx) - Consistency heatmap grid, mastery trend lines, and CSV exporter.
- [video_prompts.md](file:///C:/Users/Temple%20Lodge/.gemini/antigravity/brain/95ce0847-9b49-4094-82e3-39ef79ce3034/video_prompts.md) - Artifact with 12 prompts for Gemini Video Generation.

---

## 🚀 Build and Deployment Rules

- **Relative Paths**: Vite is configured with `base: './'` and `build.outDir: 'out'` to ensure assets resolve relatively, making it compatible with Netlify drag-and-drop or subdirectory hosting.
- **Build Output**: Run `npm run build` to generate the production bundle inside `./out`.
