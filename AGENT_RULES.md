# PEARL — Agent Rules

1. Inspect the existing repository before making changes.
2. Never replace working architecture without a documented reason in `DECISIONS.md`.
3. Keep `src/engine/` completely universe-agnostic. World-specific geometry, shaders, and audio tuning belong inside `src/universes/<id>/`.
4. Do not introduce unnecessary dependencies.
5. Strictly monochrome palette for World 001 — no blue, green, brown, or sepia tinting in textures, lights, sky, or post-processing.
6. **Per-world art direction isolation:** Only **CH 03 — The White City** uses the Messenger-inspired stylised aesthetic. CH 01 (The Lighthouse) keeps its monochrome cinematic atmosphere; CH 02 (Subterra Spire) keeps its colourful futuristic underground identity. Shared infrastructure (`src/engine/`, `world-engine/`) must never impose a shared artistic identity.
7. No game HUD clutter (no health bars, minimaps, compasses, inventories, or colorful UI).
7. Always verify with `tsc`, `vite build`, and live rendered inspection before claiming completion.
8. Update `progress.md` after every development iteration.
9. Update `teachme.md` with beginner-friendly explanations of new technical systems.
10. Document incomplete features, limitations, and known bugs explicitly.
