# PEARL — Development Progress

## Iteration 1 — Pre-Hackathon Engine & World 001 (The Lighthouse)
**Date:** 2026-12-19

### Completed
- **Project initialization** at `/Users/sriramdarla/.gemini/antigravity/scratch/pearl` (React 18.3, TypeScript 5.6, Vite 5.4, Three.js 0.169, `@react-three/fiber` 8.17, `@react-three/drei` 9.114, `@react-three/postprocessing` 2.16, `postprocessing` 6.36).
- **Mandatory documentation** created: `ARCHITECTURE.md`, `DECISIONS.md`, `TASKS.md`, `AGENT_RULES.md`, `progress.md`, `teachme.md`.
- **Reusable Universe Engine (`src/engine/`):**
  - `types.ts`: shared interfaces for universes, quality profiles (`low` / `medium` / `high`), broadcasts, colliders, interactables, and persistence.
  - `registry.ts`: content-as-packages channel registry.
  - `simulation.ts`: deterministic PRNG (`mulberry32`), 2D value noise, fBm, and ridged noise.
  - `persistence.ts`: `localStorage` persistence (`pearl:state:v1`) for last channel, quality, mute state, last player pose, and discovered clues.
  - `audio/AudioEngine.ts`: procedural Web Audio synthesizer for coastal wind, shore-responsive surf, foghorn, distant thunder, wood creaks, and wet/dry footsteps.
  - `player/FirstPersonController.tsx`: pointer-lock look, WASD + Shift movement, velocity damping, head-bob, terrain-following elevation, walkability guard, circle colliders, interactable proximity detection, and intro settle sway.
  - `effects/MonochromeFilmEffect.tsx`: single-pass 35mm monochrome post-processing shader (strict luminance conversion, filmic S-curve, grain, subtle flicker, gate weave, faint scratches/dust, gentle vignette, and barrel distortion).
  - `world/WorldLoader.tsx`: Canvas error boundary, Suspense wrapper, ACES filmic tone mapping, and dynamic quality DPR.
- **Vintage CRT Television (`src/tv/`):**
  - `CRTTelevision.tsx` + `tv.css`: monochrome CRT bezel, scanlines, glass glare, live animated lighthouse broadcast preview canvas, rotating tuner dial, channel selector, broadcast dispatch readout, quality/audio toggles, and `ENTER UNIVERSE` button.
  - `CRTTransition.tsx`: brief static burst, horizontal tearing, and phosphor collapse transition into/out of the 3D world.
- **World 001 — The Lighthouse (`src/universes/lighthouse/`):**
  - `heightmap.ts`: deterministic island, headland plateau, winding rocky causeway, landing coast, and slope/shore queries.
  - `textures.ts`: procedural grayscale PBR textures (weathered masonry, basalt rock, driftwood).
  - `components/Terrain.tsx`: displaced coastal terrain with vertex-colored wet tide line, dark cliffs, shingle path, and lichen headland.
  - `components/CoastalDetails.tsx`: instanced organic boulders (with colliders), scree stones, swaying coastal grass, and distant horizon sea stacks.
  - `components/LighthouseTower.tsx`: stone plinth, tapered masonry tower, arched doorway, slit windows, corbeled gallery, iron railing, lantern room with mullions, dome cupola, dual rotating volumetric fog beams, keeper's stone cottage, and dry-stone boundary wall.
  - `components/TurbulentOcean.tsx`: custom GLSL layered-wave ocean with shore proximity foam, whitecaps, Fresnel overcast reflection, lightning response, and exponential fog blending.
  - `components/WeatherSystem.tsx`: overcast storm-cloud sky dome shader, drifting low sea-mist planes, wind-driven rain/spray particles, and occasional distant lightning synced to audio thunder.
  - `components/Interactables.tsx`: three grounded environmental storytelling props inspectable with `[E]` (mooring post & flickering storm lantern, keeper's oil ledger crate, cast-iron fog bell pedestal).
  - `LighthouseScene.tsx` & `definition.ts`: full universe assembly and broadcast metadata.

### Verification Status
- `tsc -b && vite build`: **Passed** (`dist/assets/index-akeAACwk.js`, 1.84s, 0 errors).
- Dev server: **Running** at `http://localhost:5173`.
- Live browser screenshot/visual inspection: **Blocked / Pending** — Chrome remote debugging (`DevToolsActivePort`) was not active in the user's Chrome session, so the `browser` subagent could not attach to capture screenshots or inspect WebGL console output.

### Known Limitations & Outstanding Items
- Visual composition, fog density, lighting contrast, and ocean foam balance have **not yet been visually inspected in a rendered browser** — requires one pass once you open `http://localhost:5173` (or enable Chrome remote debugging so the browser agent can capture screenshots).
- Persistence currently uses browser `localStorage`; FastAPI + SQLite backend is deferred to the next phase.
- Autonomous inhabitants / LLM dialogue adapter are not yet implemented (deferred per pre-hackathon scope).

### Next Recommended Steps
1. Open `http://localhost:5173` in your browser (or enable `chrome://inspect/#remote-debugging` and ask me to re-run visual QA) to inspect:
   - CRT TV interface & transition timing
   - Initial spawn framing of the lighthouse
   - Fog density & contrast ratio (tower should remain imposingly visible through mist)
   - Ocean wave height, foam ring, and walking collision along the causeway
2. Tune any visual/lighting/fog values from that live pass, then freeze `src/engine/` and `src/tv/` for the hackathon.

---

## Iteration 2 — Standalone Reusable World Engine (`world-engine/`)
**Date:** 2026-12-19

### Preservation
- **World 001 — The Lighthouse (`src/universes/lighthouse/`)** and `src/engine/` were left **100% untouched** as the first successful reference implementation.

### Completed
- Created isolated, idle-by-default [world-engine/](file:///Users/sriramdarla/.gemini/antigravity/scratch/pearl/world-engine):
  - `README.md` — concise, low-token entry point for humans and AI coding agents.
  - `tsconfig.json` — standalone strict TypeScript check for the engine.
  - `core/`: `worldSpec.ts` (all-optional creative specification schema), `engineTypes.ts` (world-agnostic spatial/lifecycle contracts), `math.ts` (deterministic PRNG & noise utilities).
  - `systems/`: `collision.ts`, `proceduralTexture.ts`, `storage.ts`, `audioGraph.ts`, `index.ts` — opt-in technical utilities with zero creative defaults.
  - `templates/`: `WORLD_SPEC_TEMPLATE.md` and `world-manifest.schema.json`.
  - `adapters/`: `pearlTvAdapter.ts` (bridges to Pearl's CRT TV) and `backendPersistenceAdapter.ts` (optional async FastAPI/SQLite/LLM interface).
  - `generation/create-world.mjs` — zero-dependency, zero-AI-token CLI scaffolder producing a blank world (`world.spec.json`, `<Name>Scene.tsx`, `definition.ts`).
  - `documentation/`: `LIGHTHOUSE_BENCHMARK.md`, `QUALITY_CHECKLIST.md`, and `TOKEN_EFFORT_LOG.md`.

### Verification
- Standalone engine type-check (`tsc -p world-engine/tsconfig.json`): **Passed (0 errors)**.
- Scaffolder dry-run (`create-world.mjs --id dry-run-test --out /tmp/pearl-dry-run-test`): **Passed** — verified zero creative carryover from The Lighthouse (`monochrome: false`, no fog, no ocean, no maritime props).
- Main Pearl + Lighthouse build (`tsc -b && vite build`): **Passed (1.84s, 0 errors)**.

---

## Iteration 3 — First Generation Validation (`World 002 — Subterra Spire`)
**Date:** 2026-12-19

### Preservation
- **World 001 — The Lighthouse (`src/universes/lighthouse/`)** remained **100% untouched**.

### Built
- Scaffolded `src/universes/subterra-spire/` using `world-engine/generation/create-world.mjs`.
- Implemented **Subterra Spire** (colorful futuristic underground cavern city — zero monochrome filter, fog, ocean, rain, or maritime audio):
  - `world.spec.json` — full creative specification.
  - `subterraTextures.ts` — full-color procedural slate grid, illuminated megablock facades, and brushed pavilion walls using `createCanvasTexture`.
  - `subterraAudio.ts` — geothermal turbine hum, crystalline chimes, and crisp tile footsteps built on `BaseAudioGraph`.
  - `SubterraSpireScene.tsx` — vaulted basalt cavern dome, central geothermal spire with glowing cyan/amber rings, flanking megablocks, glowing hydroponic terrace, floating luminous dust motes, **enterable Transit Archive Pavilion** with open doorway and rotating crystal hologram, and 3 `[E]`-inspectable storytelling objects (including readable *Strata Report 14-C* inside the pavilion).
  - `definition.ts` — Pearl channel metadata, broadcasts, and a custom colorful CRT `previewRenderer`.

### Leaks Found & Fixed
- **`CRTTelevision.tsx` preview leak:** Previously hardcoded the Lighthouse silhouette for every channel. Fixed cleanly by adding optional `previewRenderer?` to `UniverseDefinition` (`src/engine/types.ts`) and updating `CRTTelevision.tsx` so each universe can render its own live CRT preview (CH 01 fallback preserved intact). Also stopped showing `CH 02` as an offline button once registered.

### Missing Engine Capabilities Identified
- **AABB / wall-segment colliders:** `FirstPersonController` only accepts `CircleColliderXZ` primitives, so straight walls with doorways had to be approximated with closely spaced circles.
- **Channel UI note:** `tv.css` / `CRTTelevision.tsx` bezel styling and `src/index.css` note/pause overlays are still strictly monochrome CRT styling (intentional for the television hardware frame, though the 3D world inside CH 02 is full-color).

### Verification
- `tsc -b && vite build`: **Passed (1.72s, 0 errors)** with both CH 01 and CH 02 bundled.
- `tsc -p world-engine/tsconfig.json`: **Passed (0 errors)**.
- Visual browser check: **Not yet performed** (Chrome remote debugging unavailable in this session).
