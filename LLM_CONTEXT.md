# PEARL — LLM Context Document

> Paste or attach this file to onboard a new LLM session on **Pearl** without having to scan the entire repository.

## 1. What Pearl Is
**Pearl** (a STARDUST Experimental Project) is an interactive parallel-universe television built for a 12-hour hackathon.
- **Core premise:** Every channel on a vintage CRT television is an independent, explorable 3D universe with its own art direction, atmosphere, audio, and rules.
- **Project path:** `/Users/sriramdarla/Desktop/pearl`
- **Remote repo:** `https://github.com/SriramDarla/pearl.git` (`main`, author `SriramDarla` / `sriram.ad.dev@gmail.com`)
- **Run script:** `./start.sh` (dev at `http://localhost:5173`) or `./start.sh --build` (production preview)
- **Target hardware:** Apple M1 MacBook Air (8 GB unified RAM)

## 2. Tech Stack (Zero Extra Dependencies)
- React 18.3, TypeScript 5.6, Vite 5.4
- Three.js 0.169, `@react-three/fiber` 8.17, `@react-three/drei` 9.114
- `@react-three/postprocessing` 2.16, `postprocessing` 6.36
- Procedural Web Audio API (no external copyrighted audio assets)
- `localStorage` persistence (`pearl:state:v1`) — FastAPI + SQLite + LLM adapter deferred to post-hackathon

## 3. Core Architecture & Directory Map
```
pearl/
├── start.sh                       # One-command dev/build launcher
├── ARCHITECTURE.md / DECISIONS.md / TASKS.md / AGENT_RULES.md
├── progress.md / teachme.md       # Living iteration log & beginner guide
├── VISUAL_RESEARCH.md / RENDERING_ROADMAP.md
├── world-engine/                  # Standalone, creatively neutral reusable framework
│   ├── core/                      # worldSpec.ts, engineTypes.ts (CircleColliderXZ, BoxColliderXZ), math.ts
│   ├── systems/                   # collision.ts, proceduralTexture.ts, storage.ts, audioGraph.ts
│   ├── templates/                 # WORLD_SPEC_TEMPLATE.md, world-manifest.schema.json
│   ├── adapters/                  # pearlTvAdapter.ts, backendPersistenceAdapter.ts
│   ├── generation/                # create-world.mjs (zero-token CLI scaffolder)
│   ├── tests/                     # collision.test.ts (9 automated tests)
│   ├── documentation/             # LIGHTHOUSE_BENCHMARK.md, QUALITY_CHECKLIST.md, TOKEN_EFFORT_LOG.md
│   └── tsconfig.json              # Independent strict TS check
└── src/
    ├── App.tsx                    # TV ↔ world switching, ESC menu, notes, persistence
    ├── index.css                  # Full-viewport fixed layout, monochrome CRT overlays
    ├── tv/                        # CRTTelevision.tsx, CRTTransition.tsx, tv.css
    ├── engine/                    # Shared host infrastructure (no creative identity)
    │   ├── types.ts               # UniverseDefinition, ColliderCircle, ColliderBox, QUALITY_PROFILES
    │   ├── registry.ts            # Channel registry (CH 01, CH 02, CH 03)
    │   ├── persistence.ts         # localStorage read/write helpers
    │   ├── simulation.ts          # mulberry32, fbm2D, ridgedNoise2D
    │   ├── audio/AudioEngine.ts   # Procedural coastal soundscape (used by CH 01)
    │   ├── effects/MonochromeFilmEffect.tsx  # Single-pass 35mm B&W shader (used by CH 01)
    │   ├── player/FirstPersonController.tsx  # FPS controller + circle & AABB collision
    │   └── world/WorldLoader.tsx  # Error boundary, Suspense, full-viewport <Canvas>
    └── universes/
        ├── lighthouse/            # CH 01 — The Lighthouse (lazy-loaded)
        ├── subterra-spire/        # CH 02 — Subterra Spire (lazy-loaded)
        └── white-city/            # CH 03 — The White City v2 (lazy-loaded)
            ├── cityLayout.ts      # BuildingSpec list + colliders/heights/ceilings (single source of truth)
            ├── meshBuilder.ts     # Mesher: merges primitives into one vertex-coloured geometry
            └── components/        # WhiteCityBuildings, WhiteCityWorld, BlankAvatar, ThirdPersonController
```

## 4. The Three Channels (Strict Creative Independence)

| Channel | ID | Perspective | Aesthetic & Key Features |
| :--- | :--- | :--- | :--- |
| **CH 01** | `lighthouse` | First-person (`FirstPersonController`) | **Strict monochrome**, early-20th-century coastal storm, heightmap island, procedural masonry/rock/wood PBR textures, custom GLSL turbulent ocean with shore foam, rotating volumetric fog beams, drifting mist, rain, distant lightning/thunder, 35mm film postprocessing, 3 `[E]`-inspectable clues. **Keep untouched.** |
| **CH 02** | `subterra-spire` | First-person (`FirstPersonController`) | **Full-color futuristic underground cavern city** (cyan, amber, cobalt, coral, emerald), fitted shadow frustum (`±44`), baked-once `<Environment resolution={256} frames={1}>` IBL, custom turbine/chime audio, enterable Archive Pavilion using exact AABB `boxColliders`, rotating crystal core, 3 `[E]`-inspectable clues. **Keep untouched.** |
| **CH 03** | `white-city` | Third-person over-the-shoulder (`ThirdPersonController`) | **Connected World 001 (v2).** The **only** world using the *Messenger*-inspired stylised aesthetic: chunky rounded storybook miniature, **entirely white** (blank canvas). Floating circular island, fountain plaza, **15 hollow enterable buildings** (doors auto-face the plaza; windows are glassless openings; 7 two-floor buildings have an open-stringer stair + mezzanine loft), five roof types (gable/hip/dome/cone/flat), round-canopy trees, lamps, planters, gradient sky + cloud banks. Avatar is a blank white chibi (oversized round head, egg body, stubby limbs). 6 `[E]`-inspectable notes. |

## 5. Mandatory Rules (Do Not Violate)
1. **Per-world art direction isolation:** Never impose a shared visual style. *Only* CH 03 uses the Messenger-inspired aesthetic (white-only, blank canvas).
2. **Do not modify** `src/universes/lighthouse/`, `src/universes/subterra-spire/`, `FirstPersonController.tsx`, or `CRTTelevision.tsx` unless explicitly asked.
3. **Zero game HUD clutter:** No health bars, minimaps, compasses, or colorful overlays.
4. **Add new worlds via the scaffolder:** `node world-engine/generation/create-world.mjs --id <id> --name "<Name>" --channel 04`
5. **Prevent spawn/persistence feedback loops:** Always capture `initialPose` once via `useRef` and guard initialization `useEffect` with an `initializedRef` (fixed a ~2.5s backwards-jump bug in CH 03).
6. **Keep performance M1-friendly:** Shared memoized materials (with unmount disposal), zero per-frame `new THREE.Vector3()` allocations in `useFrame`, baked-once `<Environment frames={1}>`, `React.lazy()` per world.
7. **Always verify before finishing:** Update `progress.md` and `teachme.md`, and run all three checks below.

## 6. Verification Commands & Current Status
```bash
node world-engine/tests/collision.test.ts          # 9 passed, 0 failed
node_modules/.bin/tsc -p world-engine/tsconfig.json # 0 errors
npm run build                                       # tsc -b && vite build (0 errors, ~2.3s)
```
- **Latest lazy chunks:** `index` `983.88 kB` (`274.74 kB` gzip) · `LighthouseScene` `92.29 kB` · `WhiteCityScene` `34.64 kB` · `SubterraSpireScene` `16.30 kB` · `proceduralTexture` `55.95 kB` · `FirstPersonController` `4.09 kB` · `collision` `0.95 kB`.
- **Unverified in-session:** Live browser visual QA across CH 01/02/03 (Chrome remote debugging was unavailable), FPS/RAM profiling, and live visual check of CH 03 v2 (lighting balance, shadows, FPS). Door/stair walkability and geometry generation were verified headlessly.
