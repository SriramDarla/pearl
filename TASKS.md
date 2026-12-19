# PEARL — Task Tracker

## Pre-Hackathon Foundation (World 001: The Lighthouse)
- [x] Initialize project directory, TypeScript, Vite, and documentation structure
- [x] Build reusable universe engine (`types`, `registry`, `simulation`, `persistence`, `WorldLoader`)
- [x] Build procedural Web Audio engine (`AudioEngine.ts`)
- [x] Build `FirstPersonController` with smooth damping, head-bob, terrain-following, and collision
- [x] Build custom 35mm monochrome post-processing shader (`MonochromeFilmEffect.tsx`)
- [x] Build vintage CRT television interface (`CRTTelevision.tsx`) and entry/exit transition (`CRTTransition.tsx`)
- [x] Build World 001 — The Lighthouse:
  - [x] Deterministic coastline/cliff/island heightmap (`heightmap.ts`)
  - [x] Procedural monochrome PBR textures (`textures.ts`)
  - [x] Terrain mesh with wet/dry/gravel/moss shading (`Terrain.tsx`)
  - [x] Instanced boulders, stones, driftwood, grass tufts, and distant sea stacks (`CoastalDetails.tsx`)
  - [x] Detailed masonry lighthouse tower, lantern room, gallery railing, keeper's cottage, rotating volumetric beam (`LighthouseTower.tsx`)
  - [x] Custom GLSL turbulent ocean with shore foam and Fresnel reflections (`TurbulentOcean.tsx`)
  - [x] Overcast sky dome, moving sea mist, rain/spray particles, occasional distant lightning (`WeatherSystem.tsx`)
  - [x] Interactable environmental storytelling objects (`Interactables.tsx`)
  - [x] Audio configuration (`lighthouseAudio.ts`)
- [x] Run TypeScript check and production build (`tsc -b && vite build` passed in 1.84s)
- [ ] Visual inspection across spawn & exploration viewpoints (blocked: Chrome remote debugging not enabled)
- [ ] Iterate on composition, lighting, fog density, and film grain after visual inspection
- [x] Update `progress.md` and `teachme.md`

## Post-Foundation (Hackathon Backlog)
- [ ] FastAPI + SQLite persistence backend
- [ ] Autonomous inhabitants with deterministic schedules + LLM dialogue adapter
- [ ] Additional channels (World 002, World 003)
- [ ] Cross-universe broadcast anomalies & mysteries
