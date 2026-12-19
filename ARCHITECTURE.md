# PEARL — System Architecture

**Pearl** is an interactive parallel-universe television platform (a STARDUST Experimental Project). Every channel on the vintage CRT television opens into a self-contained, explorable 3D universe with its own atmosphere, rules, broadcasts, and persistence.

## Layer Overview

```
┌──────────────────────────────────────────────────────────┐
│  Television Interface (src/tv/)                          │
│  CRTTelevision · CRTTransition · Broadcast preview       │
└─────────────────────────┬────────────────────────────────┘
                          │ selects channel
┌─────────────────────────▼────────────────────────────────┐
│  Reusable Universe Engine (src/engine/)                  │
│  registry · simulation · persistence · WorldLoader       │
│  FirstPersonController · AudioEngine · MonochromeFilm    │
└─────────────────────────┬────────────────────────────────┘
                          │ mounts package
┌─────────────────────────▼────────────────────────────────┐
│  Universe Packages (src/universes/<id>/)                 │
│  definition.ts · heightmap · textures · Scene · Audio    │
│  Example: src/universes/lighthouse/ (CH 01)              │
└──────────────────────────────────────────────────────────┘
```

## Module Contracts

### `src/engine/types.ts`
Defines the shared interfaces every universe package implements:
- `UniverseDefinition`: channel number, id, title, subtitle, tagline, broadcast items, spawn pose, quality defaults, `SceneComponent`.
- `ColliderCircle`: XZ cylinder collision primitive (`x`, `z`, `radius`, `label?`) consumed by `FirstPersonController`.
- `TerrainQuery`: `(x: number, z: number) => number` elevation query and `isWalkable(x, z)` slope/shoreline guard.
- `InteractableItem`: world-space object with `id`, `position`, `radius`, `label`, `noteTitle`, `noteBody`.
- `QualityLevel`: `'low' | 'medium' | 'high'` scaling ocean segments, instanced counts, rain particles, and shadow map size.

### `src/engine/registry.ts`
- **Inputs**: static array of `UniverseDefinition` packages.
- **Outputs**: lookup helpers (`getUniverses()`, `getUniverseById()`, `getAdjacentUniverse()`).
- **Goal**: adding a new universe requires creating a folder in `src/universes/` and registering it in one line.

### `src/engine/simulation.ts`
- Deterministic seeded PRNG (`mulberry32`), 2D/3D value noise + fBm utilities, and a lightweight simulation clock so worlds remain deterministic and reproducible across reloads.

### `src/engine/persistence.ts`
- Stores per-universe state in `localStorage` (`pearl:state:v1`):
  - Last player position and yaw/pitch
  - Discovered interactable IDs
  - Total time spent inside each universe
  - Last tuned channel

### `src/engine/player/FirstPersonController.tsx`
- Smooth WASD movement, Shift fast walk, pointer lock mouse look, gentle landing absorb-in delay (first few seconds let the user take in the vista), terrain-following camera height, subtle footstep head-bob, velocity damping, and circle/boundary collision resolution.
- Calls `onStep(surface)` hook so the audio engine triggers gravel/rock footsteps synchronized to movement.

### `src/engine/audio/AudioEngine.ts`
- Pure Web Audio API procedural soundscape synthesizer (zero external copyrighted audio required):
  - Multi-band filtered pink noise for coastal wind with slow LFO gusts
  - Rhythmic surf / wave crash generator modulated by proximity to shore
  - Distant low-brass foghorn resonance triggered on an atmospheric interval
  - Occasional wooden creaking / structural groans
  - Distant rolling thunder aligned with lightning flashes
  - Position-aware gravel/rock footstep bursts

### `src/engine/effects/MonochromeFilmEffect.tsx`
- Single-pass postprocessing `Effect` implementing restrained 35mm black-and-white film aesthetics:
  - Strict luminance conversion (no sepia, blue, green, or brown tint)
  - Filmic contrast S-curve preserving deep blacks and bright mist
  - Fine animated film grain
  - Very subtle exposure flicker & gate weave
  - Rare, faint vertical scratch & dust specks
  - Gentle edge vignette & subtle barrel lens distortion

### `src/tv/`
- `CRTTelevision.tsx`: Physical vintage CRT chassis with bezel curvature, scanlines, rolling signal interference, live canvas broadcast simulator, tactile channel knob/buttons, and ENTER button.
- `CRTTransition.tsx`: Brief static/flicker/vertical-collapse transition between the TV screen and the live 3D universe.

## Future Backend Integration
The frontend engine contracts are designed to accept a FastAPI + SQLite + provider-independent LLM backend later without modifying universe scenes (swap `persistence.ts` adapter and attach an agent dialogue hook to `InteractableItem`/NPC entities).
