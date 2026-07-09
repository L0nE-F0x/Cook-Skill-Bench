# Vibe Forge guardrails

You are building **Cook Skill Bench** — a real, polished, multi-file front-end web app (no backend).

- Use a modern stack: default **Vite + React + TypeScript** (or the stack named in SPEC.md).
- Implement the full feature set with real architecture; persist data in the browser (IndexedDB/localStorage).
- Requirements: `SPEC.md`; build steps: `BUILD.md`; revisions (if any): `REVISE.md`.
- Emit a **static build to `./out` with relative paths** (Vite: `base:'./'`, `build.outDir:'out'`), then run `npm install && npm run build`.
- Signal completion by writing `.vibeforge/result.json` = `{"status":"done","entry":"out/index.html"}`.
- No single-file toys. Finished, working code only.