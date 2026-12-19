# Token & Development Effort Log

Tracks the practical payoff of extracting `world-engine/` from World 001.

| World | Scaffold Method | Infrastructure Rebuilt? | Prompt Scope | Build Status | Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **001 — The Lighthouse** | Built from scratch alongside Pearl engine & CRT TV | Yes (full React/Vite/R3F/Audio/PostFX/TV/Docs) | 2 comprehensive master briefs | `tsc -b && vite build` passed (1.84s) | Baseline reference implementation (~25 files written across `src/` and root docs). |
| **Controlled Dry-Run (`dry-run-test`)** | `node world-engine/generation/create-world.mjs` | No | 1 CLI command (0 AI tokens) | Verified scaffold output cleanly | Proves isolated, creatively neutral world creation without touching Lighthouse. |
| **002 — *(Next World)*** | `create-world.mjs` + world-specific creative spec | No | World-specific creative spec only | Pending | Record prompt size, files changed, and build time here. |

### First Generation Validation — World 002 (`subterra-spire`)
- **Scaffold method:** `node world-engine/generation/create-world.mjs --id subterra-spire --name "Subterra Spire" --channel 02`
- **World-specific code written:** **867 lines** across 5 files (`definition.ts`: 104, `subterraAudio.ts`: 114, `subterraTextures.ts`: 140, `SubterraSpireScene.tsx`: 448, `world.spec.json`: 61).
- **Engine/host code reused:** **~913 lines** (`FirstPersonController.tsx`, `WorldLoader.tsx`, `persistence.ts`, `world-engine/core/*`, `world-engine/systems/*`).
- **Additional npm dependencies:** **0**.
- **Engine/TV changes required:** Minimal surgical fix — added optional `previewRenderer?` to `UniverseDefinition` (`src/engine/types.ts`, +1 line), registered channel in `src/engine/registry.ts` (+2/-1 lines), and updated `src/tv/CRTTelevision.tsx` (+14/-10 lines) to stop leaking the Lighthouse preview silhouette onto other channels and dynamically hide `CH 02` from the offline list.
- **Missing capability identified:** AABB / box / wall-segment colliders for straight interior walls and doorways (worked around with spaced circle colliders for the enterable Archive Pavilion).
- **Build result:** `tsc -b && vite build` passed in **1.72s** (0 errors), `tsc -p world-engine/tsconfig.json` passed (0 errors).
