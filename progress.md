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

---

## Iteration 4 — Pre-Hackathon Stabilisation (World Engine v0.1)
**Date:** 2026-12-19

### Summary
Completed the scoped AABB collider improvement justified by World 002 validation and prepared Pearl for its pre-hackathon freeze. **World 001 — The Lighthouse (`src/universes/lighthouse/`)** was not modified.

### Implemented
- Added `BoxColliderXZ` to [engineTypes.ts](file:///Users/sriramdarla/Desktop/pearl/world-engine/core/engineTypes.ts) and `ColliderBox` to [types.ts](file:///Users/sriramdarla/Desktop/pearl/src/engine/types.ts).
- Added `resolveBoxCollidersXZ` and combined deterministic `resolveCollidersXZ` to [collision.ts](file:///Users/sriramdarla/Desktop/pearl/world-engine/systems/collision.ts) and re-exported them in [index.ts](file:///Users/sriramdarla/Desktop/pearl/world-engine/systems/index.ts).
- Updated [FirstPersonController.tsx](file:///Users/sriramdarla/Desktop/pearl/src/engine/player/FirstPersonController.tsx) to accept optional `boxColliders?: ColliderBox[]` and delegate resolution to `resolveCollidersXZ`.
- Updated [SubterraSpireScene.tsx](file:///Users/sriramdarla/Desktop/pearl/src/universes/subterra-spire/SubterraSpireScene.tsx) to replace the Archive Pavilion circle-wall approximation and megablock circles with exact AABB `boxColliders`, preserving the open 4.0m south doorway and keeping circular colliders for the spire, planter, kiosk, and pedestal.
- Added automated collision test suite at [collision.test.ts](file:///Users/sriramdarla/Desktop/pearl/world-engine/tests/collision.test.ts) covering all 9 required scenarios.
- Updated [QUALITY_CHECKLIST.md](file:///Users/sriramdarla/Desktop/pearl/world-engine/documentation/QUALITY_CHECKLIST.md) and [DECISIONS.md](file:///Users/sriramdarla/Desktop/pearl/DECISIONS.md) (ADR-007).

### Tests & Verification Actually Executed
- `node world-engine/tests/collision.test.ts`: **9 passed, 0 failed**.
- `tsc -p world-engine/tsconfig.json`: **Passed (0 errors)**.
- `tsc -b && vite build`: **Passed (1.72s, 0 errors)**.
- Browser-based visual & runtime inspection: **Not executed in this turn** (Chrome remote debugging was unavailable in this environment).

### Remaining Limitations & Stable State
- Visual inspection of both CH 01 (Lighthouse) and CH 02 (Subterra Spire) — including live channel switching, CRT preview renderers, Archive Pavilion walk-in feel, and lighting balance — still needs a quick manual check in the browser via `./start.sh`.
- All other backlog items (NPCs, AI orchestration, FastAPI/SQLite backend) remain intentionally frozen outside v0.1 scope.

---

## Iteration 5 — Visual Quality Research & Rendering Benchmark
**Date:** 2026-12-19

### Completed (Research & Planning Only — Zero Code Changes)
- Researched 7 WebGL/Three.js references (*The Monolith Project*, *CROSSTOWN*, *Valley Ride*, *Messenger*, *Fantasynth*, *HelloRacer*, *HexGL*) and explicitly documented what was verified from published breakdowns vs. unverified (no live browser inspection available in this session).
- Audited Pearl's rendering pipeline (`WorldLoader.tsx`, `types.ts`, `MonochromeFilmEffect.tsx`, `LighthouseScene.tsx`, `SubterraSpireScene.tsx`, `package.json`).
- Created [VISUAL_RESEARCH.md](file:///Users/sriramdarla/.gemini/antigravity/scratch/pearl/VISUAL_RESEARCH.md) — replaced by canonical Desktop path `/Users/sriramdarla/Desktop/pearl/VISUAL_RESEARCH.md`.
- Created [RENDERING_ROADMAP.md](file:///Users/sriramdarla/Desktop/pearl/RENDERING_ROADMAP.md) — prioritised Tier 1/2/3 roadmap tailored to an Apple M1 MacBook Air (8 GB RAM).

### Key Findings
- **Biggest missing visual multiplier:** Per-world Image-Based Lighting / environment maps (`PMREMGenerator` / Drei `<Environment>`).
- **Quick correctness bug spotted:** Subterra Spire's directional shadow light uses Three.js's tiny default ortho frustum (±5 units) and default `512` shadow map.
- **Startup/memory win:** Both worlds are currently bundled eagerly into one `1.09 MB` chunk; `React.lazy()` will keep boot fast as more channels are added.
- **Minor type leakage spotted:** `QUALITY_PROFILES` in `src/engine/types.ts` still contains Lighthouse-named keys (`oceanSegments`, `boulderCount`, `rainCount`).

### Next Step
Await approval before implementing Tier 1 items from `RENDERING_ROADMAP.md` (starting with per-world IBL + shadow frustum fix).

---

## Iteration 6 — Tier 1 Rendering Improvements
**Date:** 2026-12-19

### Baseline Build (Before)
- Single monolithic chunk: `dist/assets/index-BVyRzBaB.js` — **1,088.27 kB** (`302.17 kB` gzip)
- `dist/assets/index-DrYHUG0n.css` — `6.81 kB` (`2.10 kB` gzip)

### Completed (Stages A, B, C)
- **Stage A — Subterra Spire Shadow Frustum** ([SubterraSpireScene.tsx](file:///Users/sriramdarla/Desktop/pearl/src/universes/subterra-spire/SubterraSpireScene.tsx)):
  - Added explicit orthographic shadow bounds (`left/right/top/bottom = ±44`, `near = 5`, `far = 125`) covering the cavern plaza, megablocks, geothermal spire, and Archive Pavilion.
  - Wired `shadow-mapSize={[profile.shadowMapSize, profile.shadowMapSize]}` (`1024` low / `2048` med & high) plus `shadow-bias={-0.0005}` and `shadow-normalBias={0.04}`.
- **Stage B — Per-World Baked-Once IBL** ([SubterraSpireScene.tsx](file:///Users/sriramdarla/Desktop/pearl/src/universes/subterra-spire/SubterraSpireScene.tsx)):
  - Added Drei `<Environment resolution={256} frames={1} environmentIntensity={0.62}>` with `<Lightformer>` panels matched to Subterra Spire's cyan/amber/cobalt/coral/emerald palette.
  - `frames={1}` bakes once on mount with zero per-frame capture cost and zero external HDR downloads. Scoped strictly to **Subterra Spire** — **The Lighthouse** receives zero environment map change.
- **Stage C — Lazy-Loaded Worlds (`React.lazy()`)**:
  - Updated [lighthouse/definition.ts](file:///Users/sriramdarla/Desktop/pearl/src/universes/lighthouse/definition.ts) and [subterra-spire/definition.ts](file:///Users/sriramdarla/Desktop/pearl/src/universes/subterra-spire/definition.ts) to lazily import their scene components.
  - Existing `<Suspense fallback={null}>` in `WorldLoader.tsx` handles chunk loading without modifying `WorldLoader.tsx`.

### Measured Build After
- `dist/assets/index-DPVsR3nL.js` — **981.17 kB** (`272.69 kB` gzip) — `-107.10 kB` (`-29.48 kB` gzip) off initial load
- `dist/assets/LighthouseScene-CCmihFt-.js` — **92.26 kB** (`26.63 kB` gzip)
- `dist/assets/SubterraSpireScene-BVtMG7k7.js` — **72.04 kB** (`25.16 kB` gzip)
- `dist/assets/FirstPersonController-sxP6b7J1.js` — **4.99 kB** (`1.99 kB` gzip)

### Verification Status
- `tsc -p world-engine/tsconfig.json`: **Passed (0 errors)**
- `tsc -b && vite build`: **Passed (2.14s, 0 errors)**
- `node world-engine/tests/collision.test.ts`: **9 passed, 0 failed**
- Live FPS, RAM, and visual inspection inside a browser: **Not measured** (no attached Chrome DevTools session). Please check shadow coverage, IBL reflection intensity, and channel-switch smoothness manually via `./start.sh`.

---

## Iteration 7 — Connected World 001: The White City (`CH 03`)
**Date:** 2026-12-19

### Preservation
- **World 001 — The Lighthouse (`src/universes/lighthouse/`)** — untouched.
- **World 002 — Subterra Spire (`src/universes/subterra-spire/`)** — untouched.
- **`src/tv/CRTTelevision.tsx` & `FirstPersonController.tsx`** — untouched.

### Implemented
- Scaffolded `src/universes/white-city/` with `node world-engine/generation/create-world.mjs`.
- [world.spec.json](file:///Users/sriramdarla/Desktop/pearl/src/universes/white-city/world.spec.json) — creative identity for Connected World 001.
- [cityLayout.ts](file:///Users/sriramdarla/Desktop/pearl/src/universes/white-city/cityLayout.ts) — single source of truth for the layered skyline, central courtyard, twin grand staircases (`y = 0 → 3.2`), upper overlook terrace, distant golden-domed spire, black stylised trees, 2 interactables, and matching AABB + circle colliders.
- [ThirdPersonController.tsx](file:///Users/sriramdarla/Desktop/pearl/src/universes/white-city/components/ThirdPersonController.tsx) — completely blank, featureless white humanoid avatar (smooth capsule proportions, no face) with procedural idle/walk/run/jump animations, smooth yaw turning, over-the-shoulder camera with pointer-lock + drag-look fallback, camera-relative movement, and camera wall collision pull-in. Reuses `resolveCollidersXZ`.
- [WhiteCityArchitecture.tsx](file:///Users/sriramdarla/Desktop/pearl/src/universes/white-city/components/WhiteCityArchitecture.tsx) — Messenger-inspired matte warm off-white & pure white buildings, pale blue domes/pitched roofs/trims, arched doorways, delicate black iron railings & trees, elevated skybridge, and one restrained golden dome accent on the distant landmark spire.
- [WhiteCityScene.tsx](file:///Users/sriramdarla/Desktop/pearl/src/universes/white-city/WhiteCityScene.tsx) — pale sky & mild distance fog, soft sunlit directional shadow rig (`±44` frustum), and baked-once `<Environment resolution={128} frames={1}>` bounce lighting (zero heavy post-processing).
- [definition.ts](file:///Users/sriramdarla/Desktop/pearl/src/universes/white-city/definition.ts) — lazy-loaded `WhiteCityScene` + custom minimalist CRT `previewRenderer`, registered as `CH 03` in [registry.ts](file:///Users/sriramdarla/Desktop/pearl/src/engine/registry.ts).

### Verification
- `tsc -p world-engine/tsconfig.json`: **Passed (0 errors)**
- `tsc -b && vite build`: **Passed (2.35s, 0 errors)**
  - `WhiteCityScene` lazy chunk: **21.04 kB** (`5.83 kB` gzip)
  - `SubterraSpireScene` lazy chunk: **16.65 kB** (`5.76 kB` gzip)
  - `LighthouseScene` lazy chunk: **92.29 kB** (`26.65 kB` gzip)
  - Shared `Lightformer`: **55.59 kB** (`19.85 kB` gzip)
  - Main shell `index`: **983.57 kB** (`273.58 kB` gzip)
- `node world-engine/tests/collision.test.ts`: **9 passed, 0 failed**.
- Live browser visual QA: **Not executed in this turn** (no attached Chrome DevTools session).

### Note
No image attachment was included in the request message, so the architecture and composition were crafted faithfully from the written description (warm off-white buildings, pale blue domes/roofs, black railings/trees, single golden distant landmark, vertical layering, and Messenger-inspired minimalism).

---

## Iteration 8 — CH 03 White City: Backwards Jump Fix & Visual Refinement
**Date:** 2026-12-19

### Root Cause of Backwards Screen Jumps (Confirmed in Code)
Every **2.5 seconds**, `ThirdPersonController.tsx` called `onSavePose(...)`, which triggered `setPersisted(...)` in `App.tsx`, creating a **new `lastPose` object and `position` array reference**. That flowed back into `WhiteCityScene.tsx` (`useMemo([initialPose])` recreated `spawn.position`), which re-triggered `ThirdPersonController.tsx`'s initialization `useEffect([camera, getHeight, spawn.position, spawn.yaw])` — **teleporting the player and camera back to the saved pose (and resetting `camPitch = 0.22`) every ~2.5s** while also causing a React/localStorage re-render hitch.

### Part A — Stability & Performance Fixes
- [WhiteCityScene.tsx](file:///Users/sriramdarla/Desktop/pearl/src/universes/white-city/WhiteCityScene.tsx): captured `initialPose` once on mount via `useRef` so periodic saves never replace `spawn`.
- [ThirdPersonController.tsx](file:///Users/sriramdarla/Desktop/pearl/src/universes/white-city/components/ThirdPersonController.tsx):
  - Added `initializedRef` so spawn initialization runs strictly once on mount.
  - Pre-allocated reusable `THREE.Vector3` refs inside `useFrame` (eliminating 5 heap allocations/frame).
  - Throttled `onSavePose` so it only fires every 3.0s **when the player actually moved** (`> 0.25m` or `> 0.08 rad`), avoiding idle React/`localStorage` churn.
  - Made pointer-lock and drag-look mutually exclusive (`dragging.current = false` when locked).
  - Added a dev-only large-delta warning (`(import.meta as { env?: { DEV?: boolean } }).env?.DEV`, silent in production).
  - Added a subtle contact shadow circle beneath the blank white avatar.

### Part B — Visual Refinement (Messenger-Inspired)
- [WhiteCityArchitecture.tsx](file:///Users/sriramdarla/Desktop/pearl/src/universes/white-city/components/WhiteCityArchitecture.tsx):
  - Switched repeated surfaces to **shared memoized `MeshStandardMaterial`s** (with proper unmount disposal) to reduce shader switches.
  - Added thin horizontal floor **string-courses**, pale-blue **upper eave bands**, crisp **arched doorway surrounds**, window **sills & lintels**, cantilevered **Juliet balconies** with slim black balusters, full 4-sided **rooftop railings**, and **stepped dome drum collars**.

### Strict Restrictions Respected
- `src/universes/lighthouse/` — **untouched**.
- `src/universes/subterra-spire/` — **untouched**.
- `FirstPersonController.tsx` & `CRTTelevision.tsx` — **untouched**.
- Zero new dependencies added.

### Verification
- `node world-engine/tests/collision.test.ts`: **9 passed, 0 failed**.
- `tsc -p world-engine/tsconfig.json`: **Passed (0 errors)**.
- `tsc -b && vite build`: **Passed (2.20s, 0 errors)** (`WhiteCityScene`: `23.47 kB` / `6.51 kB` gzip).
- Live 2-minute browser walk test & FPS capture: **Not executed in this turn** (no attached Chrome DevTools session). Please verify manually via `./start.sh` in `/Users/sriramdarla/Desktop/pearl`.

---

## Iteration 9 — CH 03 White City: Enterable Architecture
**Date:** 2026-12-19

### Preservation
- `src/universes/lighthouse/` — **untouched**.
- `src/universes/subterra-spire/` — **untouched**.
- `FirstPersonController.tsx` & `CRTTelevision.tsx` — **untouched**.
- Blank white third-person character design & spawn persistence fix — **preserved**.

### Implemented (3 Hollow Enterable Buildings)
- **[cityLayout.ts](file:///Users/sriramdarla/Desktop/pearl/src/universes/white-city/cityLayout.ts):**
  - Added single-source-of-truth specs for `BUILDING_A_RESIDENCE` (`gate-west`), `BUILDING_B_TOWER` (`mid-east-tower`), and `BUILDING_C_LANDMARK` (`center-plaza-block`), plus `enterable?: boolean`.
  - Replaced solid box colliders on those 3 buildings with accurate **hollow perimeter AABB wall colliders** leaving wide passable doorways (2.5m east door on A, 2.6m west door on B, 3.1m south & 4.0m north passage on C).
  - Updated `getCityGroundHeight(x, z, currentY = 0)` to support Building B's interior staircase + Level 2 mezzanine (`y = 3.4`) and Building C's rear interior staircase leading directly up to the Upper Overlook Terrace (`y = 3.2`).
  - Added 2 new interior interactables (`residence-table` and `tower-balcony`).
- **[ThirdPersonController.tsx](file:///Users/sriramdarla/Desktop/pearl/src/universes/white-city/components/ThirdPersonController.tsx):**
  - Extended `getHeight` prop signature to accept optional `currentY` and passed `pos.current.y` so multi-level interiors work seamlessly without breaking 2D worlds.
- **[WhiteCityEnterables.tsx](file:///Users/sriramdarla/Desktop/pearl/src/universes/white-city/components/WhiteCityEnterables.tsx) (new):**
  - **Building A — West Residence:** hollow room, real side window openings with pale-blue sills, doorway surround, ceiling slab, plaster table + ceramic vessel, minimalist reading bench, and soft overhead light.
  - **Building B — East Multi-Level Tower:** hollow ground lobby, interior straight staircase climbing west→east along the north wall, Level 2 mezzanine + south overlook balcony with delicate iron railing, open arched upper window, and soft lights.
  - **Building C — Central Landmark Hall:** grand south arched entrance, interior pale-blue sculptural columns, rear interior staircase rising cleanly onto the Upper Overlook Terrace, and quiet interior lighting.
- **[WhiteCityArchitecture.tsx](file:///Users/sriramdarla/Desktop/pearl/src/universes/white-city/components/WhiteCityArchitecture.tsx):**
  - Skipped solid box rendering for `b.enterable` buildings and passed shared `mats` to `<WhiteCityEnterables mats={mats} />`.

### Verification
- `node world-engine/tests/collision.test.ts`: **9 passed, 0 failed**.
- `tsc -p world-engine/tsconfig.json`: **Passed (0 errors)**.
- `tsc -b && vite build`: **Passed (2.31s, 0 errors)** (`WhiteCityScene`: `34.38 kB` / `8.43 kB` gzip; `LighthouseScene`: `92.29 kB`; `SubterraSpireScene`: `16.65 kB`).
- Live browser walk-through (entering all 3 doors, climbing Building B & C stairs, narrow interior camera feel): **Not executed in this turn** (no attached Chrome DevTools session). Please verify manually via `./start.sh`.

---

## Iteration 10 — Global Viewport Fix & CH 03 Visual Quality Overhaul
**Date:** 2026-12-19

### Part 1 — Global Viewport Black Bar Fix
- **Root cause:** `html, body, #root`, `.world-container`, and `WorldLoader`'s `<Canvas>` wrapper used `100vw / 100vh` without `position: fixed; inset: 0;` or `canvas { display: block }`, allowing viewport/inline-canvas rounding discrepancies to expose the `#0b0b0b` container background as a thin strip at the bottom.
- **Fixed globally:**
  - [index.css](file:///Users/sriramdarla/Desktop/pearl/src/index.css): pinned `html, body, #root` and `.world-container` to `position: fixed; inset: 0; width: 100%; height: 100%; overflow: hidden;`, added `canvas { display: block; }`, and gave `.look-hint` a restrained translucent pill backdrop for legibility across bright & dark worlds.
  - [WorldLoader.tsx](file:///Users/sriramdarla/Desktop/pearl/src/engine/world/WorldLoader.tsx): pinned the Canvas wrapper to `position: fixed; inset: 0; width: 100%; height: 100%;` and set `<Canvas style={{ width: '100%', height: '100%', display: 'block' }} />`.

### Part 2 — CH 03 White City Visual Overhaul (White City ONLY)
- **New procedural textures ([whiteCityTextures.ts](file:///Users/sriramdarla/Desktop/pearl/src/universes/white-city/whiteCityTextures.ts)):** subtle matte plaster tooth, pale limestone flagstone courtyard paving, and radial soft contact-shadow AO discs reusing `createCanvasTexture` from `world-engine/systems` (zero new dependencies).
- **[WhiteCityArchitecture.tsx](file:///Users/sriramdarla/Desktop/pearl/src/universes/white-city/components/WhiteCityArchitecture.tsx):**
  - Applied plaster textures to shared building materials and limestone paving to the courtyard floor.
  - Added soft ground contact-shadow AO skirts beneath exterior buildings and trees.
  - Added skybridge soffit arch ribs and vertical iron balusters.
  - Replaced harsh icosahedron blob trees with graceful slender tapered ink trunks, angled limbs, and smooth layered rounded foliage puffs.
- **[ThirdPersonController.tsx](file:///Users/sriramdarla/Desktop/pearl/src/universes/white-city/components/ThirdPersonController.tsx):**
  - Redesigned the **blank white humanoid avatar** silhouette: cohesive rounded upper torso, smooth waist-to-hip transition, slender tapered neck, subtly elongated ovoid head (**still completely featureless**), rounded shoulder joints, and slimmer tapered arms/legs.

### Protected Areas Untouched
- `src/universes/lighthouse/` — **untouched**.
- `src/universes/subterra-spire/` — **untouched**.
- `FirstPersonController.tsx` & `CRTTelevision.tsx` — **untouched**.

### Verification
- `node world-engine/tests/collision.test.ts`: **9 passed, 0 failed**.
- `tsc -p world-engine/tsconfig.json`: **Passed (0 errors)**.
- `tsc -b && vite build`: **Passed (2.28s, 0 errors)** (`WhiteCityScene`: `37.64 kB` / `9.35 kB` gzip; `SubterraSpireScene`: `16.30 kB`; `LighthouseScene`: `92.29 kB`).
- Live browser visual QA across CH 01/02/03 & screenshots: **Not executed in this turn** (no attached Chrome DevTools session). Please inspect via `./start.sh`.


---

## Iteration 11 — CH 03 White City v2: Messenger-style blank canvas, all buildings enterable
**Date:** 2026-12-19

### What changed (White City ONLY)
- **Layout ([cityLayout.ts](src/universes/white-city/cityLayout.ts)):** rewritten around one generic `BuildingSpec`. 15 buildings, **all hollow and enterable**, ring-arranged around a fountain plaza with doors auto-facing the centre. Colliders, stair/loft heights, camera ceilings and interior props are all derived from the same numbers.
- **Buildings ([WhiteCityBuildings.tsx](src/universes/white-city/components/WhiteCityBuildings.tsx) + [meshBuilder.ts](src/universes/white-city/meshBuilder.ts)):** each building is one merged mesh (one draw call) with baked ground-AO vertex colours: real doorway + glassless window openings, round corner pillars, cornice, chunky frames, door awning, five roof types, interior table/stools/shelf/rug/pendant lamp, and on two-floor buildings an open-stringer stair + mezzanine loft.
- **World ([WhiteCityWorld.tsx](src/universes/white-city/components/WhiteCityWorld.tsx)):** floating island diorama, paved plaza, lanes, fountain, round-canopy trees, lamps, planters, gradient sky shader, cloud banks.
- **Avatar ([BlankAvatar.tsx](src/universes/white-city/components/BlankAvatar.tsx)):** blank chibi — oversized round head (~40% of height), egg torso, stubby limbs, mitten hands, round boots.
- **Controller:** new avatar proportions, higher/farther camera, ceiling clamp (`getCeilingAt`) and an indoor-only follow light (`glowRef`, constant light count). Everything else unchanged.
- **Removed:** `WhiteCityArchitecture.tsx`, `WhiteCityEnterables.tsx` (replaced).

### Protected Areas Untouched
- `src/universes/lighthouse/`, `src/universes/subterra-spire/`, `FirstPersonController.tsx`, `CRTTelevision.tsx` — **untouched**.

### Verification
- `node world-engine/tests/collision.test.ts`: **9 passed, 0 failed**.
- `tsc -p world-engine/tsconfig.json`: **0 errors**. `tsc -b`: **0 errors**. `vite build`: **passed** (`WhiteCityScene` 34.64 kB / 12.14 kB gzip).
- Headless sanity test (not committed): walked a simulated avatar through all 15 doors to room centres, up all 7 stairs onto the lofts, checked no footprint/scenery overlaps, no snap-up from below slabs, ceiling detection indoors only. **All passed.** Total building geometry ≈ 129k vertices.
- **Not verified:** live browser visuals (lighting balance, shadow quality, FPS on M1 Air). Please inspect via `./start.sh` and tune the lights in `WhiteCityScene.tsx` if surfaces look washed out.

---

## Iteration 11 — Full-Screen Monochrome CRT Interface & Live 3D Previews
**Date:** 2026-12-19

### Preservation
- `src/universes/lighthouse/`, `src/universes/subterra-spire/`, and `src/universes/white-city/` — **100% untouched**.
- `FirstPersonController.tsx`, `WorldLoader.tsx`, `App.tsx`, and `world-engine/` — **100% untouched**.
- Zero new npm dependencies added.

### Completed
- **[src/tv/tv.css](file:///Users/sriramdarla/Desktop/pearl/src/tv/tv.css):**
  - Redesigned the interface so the entire viewport is a close-up, front-facing, curved black-and-white CRT glass tube framed by a thin dark molded bezel.
  - Added subtle scanlines, fine phosphor shadow-mask texture, barrel edge vignette, corner glass glare, slow luminance hum bar, and a phosphor-line collapse animation for power-off standby.
  - Integrated crisp monochrome bracketed on-screen display (OSD) controls directly inside the screen — no side panel or SaaS chrome.
- **[src/tv/CRTTelevision.tsx](file:///Users/sriramdarla/Desktop/pearl/src/tv/CRTTelevision.tsx):**
  - Replaced synthetic 2D canvas preview art with the **actual live 3D world `SceneComponent`** rendered inside a **single lightweight R3F `<Canvas>`** (`quality="low"`, `dpr={[1, 1.25]}`, `audioEnabled={false}`, `muted={true}`, `paused={true}`, `introLockActive={true}`).
  - Only the currently selected channel is ever mounted (zero simultaneous world renderers). Callbacks are bound to `noop` so browsing never mutates saved poses or discoveries.
  - Added `CH-` / `CH+` stepping, direct channel buttons (`01`, `02`, `03`), `PWR` toggle (unmounts the `<Canvas>` on standby for zero idle GPU cost), `Q:` quality toggle, `SND`/`MUTE` toggle, `ENTER`, and keyboard shortcuts (`Arrow` keys, `1`/`2`/`3`, `Enter`).
  - Added a brief (~520ms) horizontal-interference static burst when switching channels.

### Verification
- `node world-engine/tests/collision.test.ts`: **9 passed, 0 failed**.
- `tsc -p world-engine/tsconfig.json`: **Passed (0 errors)**.
- `tsc -b && vite build`: **Passed (2.31s, 0 errors)** (`index`: `983.58 kB` / `273.42 kB` gzip; `LighthouseScene`: `92.29 kB`; `WhiteCityScene`: `34.64 kB`; `SubterraSpireScene`: `16.30 kB`).
- Live browser visual QA & screenshots: **Not executed in this turn** (no attached Chrome DevTools session). Please check all 3 live previews, channel switching, tuning static, and power-off collapse via `./start.sh`.

---

## Iteration 12 — CRT Convex Display & Minimal Bezel Refinement
**Date:** 2026-12-19

### Preservation
- `src/universes/lighthouse/`, `src/universes/subterra-spire/`, `src/universes/white-city/`, `FirstPersonController.tsx`, `WorldLoader.tsx`, and `world-engine/` — **100% untouched**.
- Zero new npm dependencies added.

### Changes
- **[src/tv/CRTTelevision.tsx](file:///Users/sriramdarla/Desktop/pearl/src/tv/CRTTelevision.tsx):**
  - Added a shared SVG `<clipPath id="crt-convex-mask" clipPathUnits="objectBoundingBox">` using four outward-bowed quadratic Bézier curves so the entire CRT display (live 3D world preview, scanlines, phosphor texture, static, and OSD) follows an authentic convex tube silhouette instead of a flat `border-radius` rectangle.
  - Added a lightweight `.crt-curve-rim` SVG contour tracing the exact bowed edge with a dark recessed housing bevel and faint glass-lip specular highlight.
- **[src/tv/tv.css](file:///Users/sriramdarla/Desktop/pearl/src/tv/tv.css):**
  - Reduced `.crt-viewport` and `.crt-bezel` padding drastically (`clamp(2px, 0.4vw, 6px)` / `clamp(2px, 0.35vw, 5px)`) so the bowed glass tube dominates the viewport with only a thin dark outer rim.
  - Replaced flat corner rounding with `clip-path: url(#crt-convex-mask)`.
  - Overscaled `.crt-live-preview` slightly (`scale(1.06)`) to fill the curved edges cleanly with zero exposed rectangular gaps.
  - Added spherical convex glass radial shading (bright central dome lift, curved upper-left specular reflection, steep radial edge falloff) and safe corner padding on `.crt-osd-layer`.

### Verification
- `node world-engine/tests/collision.test.ts`: **9 passed, 0 failed**.
- `tsc -p world-engine/tsconfig.json`: **Passed (0 errors)**.
- `tsc -b && vite build`: **Passed (2.68s, 0 errors)** (`index`: `984.36 kB` / `273.74 kB` gzip).
- Live browser screenshot inspection: **Not executed in this turn** (no attached Chrome DevTools session). Please check the convex curvature and thin bezel manually via `./start.sh`.

---

## Iteration 13 — Vintage Aged Beige CRT Housing
**Date:** 2026-12-19

### Preservation
- `src/universes/lighthouse/`, `src/universes/subterra-spire/`, `src/universes/white-city/`, `FirstPersonController.tsx`, `WorldLoader.tsx`, and `world-engine/` — **100% untouched**.
- Existing convex Bézier CRT glass curvature, live 3D previews, scanlines, phosphor texture, tuning static, and OSD — **preserved**.

### Changes
- **[src/tv/tv.css](file:///Users/sriramdarla/Desktop/pearl/src/tv/tv.css):**
  - Replaced the black outer void with a full-viewport **warm, desaturated aged 1980s beige plastic housing** (`#c6bdaa` → `#8f8572`) with soft studio highlight gradient, matte ABS micro-grain stipple texture, and subtle outer mold-seam groove.
  - Carved a recessed dark screen well (`.crt-bezel`) with molded ambient shadow and soft plastic highlight lip separating the beige housing from the dark inner bezel and convex monochrome glass.
  - Styled a restrained manufactured lower chin strip (`.crt-chin`) with embossed `PEARL · MODEL 04` badge, recessed horizontal speaker grille slots, subtle power LED, rotary channel dial knob, and physical `POWER`/`STANDBY` push button.
- **[src/tv/CRTTelevision.tsx](file:///Users/sriramdarla/Desktop/pearl/src/tv/CRTTelevision.tsx):**
  - Mounted the lower `.crt-chin` hardware bar with live working rotary channel knob (`handleChannelStep(1)`), LED indicator, and power toggle synced with `poweredOn`.

### Verification
- `node world-engine/tests/collision.test.ts`: **9 passed, 0 failed**.
- `tsc -p world-engine/tsconfig.json`: **Passed (0 errors)**.
- `tsc -b && vite build`: **Passed (2.49s, 0 errors)** (`index`: `985.11 kB` / `273.90 kB` gzip; `index.css`: `10.43 kB` / `3.09 kB` gzip).
- Live browser visual QA: **Not executed in this turn** (no attached Chrome DevTools session). Launch `./start.sh` to inspect the aged beige housing tone and screen recess depth.
