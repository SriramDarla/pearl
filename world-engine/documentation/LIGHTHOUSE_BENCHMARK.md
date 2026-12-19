# Technical Benchmark — World 001 (The Lighthouse)

> **Important:** This document captures **technical engineering patterns**, *not* a creative template.
> Future worlds must **never** copy the Lighthouse's monochrome palette, coastal fog, ocean, rain, maritime architecture, or mood unless explicitly requested in that world's creative specification.

## What Actually Made World 001 Work Technically

1. **Single source of truth for spatial grounding (`heightmap.ts`)**
   - Terrain vertices, props, architecture, shader effects, and player elevation all query the exact same deterministic function (`getIslandHeight(x, z)`).
   - **Reusable lesson:** Every world should define one deterministic spatial/elevation or layout module so nothing floats, clips, or drifts out of sync.

2. **Procedural PBR textures without external asset risk (`textures.ts`)**
   - Offscreen `<canvas>` maps generate albedo, bump, and roughness textures with repeatable wrapping and `anisotropy: 4`.
   - **Reusable lesson:** Use `world-engine/systems/proceduralTexture.ts` (`createCanvasTexture`) for instant, offline, zero-broken-URL surface detail in *any* palette or style.

3. **Instancing for environmental density (`CoastalDetails.tsx`)**
   - Hundreds of secondary elements (boulders, stones, swaying grass, distant silhouettes) render in just a handful of `InstancedMesh` draw calls.
   - **Reusable lesson:** Keep repeated props instanced and scale counts with `QUALITY_PROFILES`.

4. **Single-pass custom shaders where they matter most**
   - One custom shader mesh handles an entire animated environment feature (e.g., ocean surface with Fresnel + proximity foam) instead of expensive layered geometry.
   - One custom `postprocessing` `Effect` delivers film character without stacking 5+ separate passes.
   - **Reusable lesson:** Invest shader budget in the 1–2 signature visual elements unique to *that* world's creative spec.

5. **Decoupled procedural audio (`AudioEngine.ts`)**
   - Web Audio API synthesis starts on user gesture, exposes live `updateMix()` spatial parameters, handles muting cleanly, and disposes on unmount.
   - **Reusable lesson:** Use `world-engine/systems/audioGraph.ts` (`BaseAudioGraph`) as the silent lifecycle shell and synthesize only the sounds *that* world needs.

6. **Tactile exploration & collision (`FirstPersonController.tsx`)**
   - Velocity damping, subtle head-bob synced to footstep triggers, walkability guard, and circle colliders (`resolveCircleCollidersXZ`).
   - Opening camera hold (`introLockActive`) gives the player a composed first impression before controls engage.
   - **Reusable lesson:** Keep controls optional and replaceable — a zero-gravity, fixed-camera, or third-person world should supply its own controller.

7. **Clean disposal & error containment (`WorldLoader.tsx`)**
   - Every manually created `BufferGeometry`, `CanvasTexture`, and `AudioContext` is disposed on unmount.
   - A React Error Boundary wraps the `<Canvas>` so WebGL failures degrade gracefully.

## Reference File Paths (Read Only When Studying a Technique)
- `src/universes/lighthouse/heightmap.ts` — deterministic spatial query
- `src/universes/lighthouse/textures.ts` — procedural canvas PBR maps
- `src/universes/lighthouse/components/TurbulentOcean.tsx` — custom vertex/fragment GLSL shader
- `src/universes/lighthouse/components/LighthouseTower.tsx` — multi-part architectural landmark + volumetric cone shader
- `src/engine/effects/MonochromeFilmEffect.tsx` — single-pass `postprocessing` `Effect` pattern
- `src/engine/player/FirstPersonController.tsx` — smoothed FPS controller + pointer lock + interactables
- `src/engine/audio/AudioEngine.ts` — Web Audio lifecycle & parameter modulation
