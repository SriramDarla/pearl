# PEARL — Architectural Decisions

## ADR-001: React 18 + R3F v8 + Three.js 0.169
- **Decision**: Use React 18.3, `@react-three/fiber` 8.17, `@react-three/drei` 9.114, `@react-three/postprocessing` 2.16, and `three` 0.169.
- **Reason**: Proven peer-dependency stability with `@react-three/postprocessing` and rapid Vite bundling for hackathon reliability.

## ADR-002: Procedural PBR Textures & Web Audio Synthesis
- **Decision**: Generate high-resolution monochrome masonry, basalt, gravel, driftwood, and foam textures procedurally on offscreen `<canvas>` elements, and synthesize the coastal soundscape via Web Audio API.
- **Reason**: Guarantees zero missing external assets, zero copyright issues, instant offline loading, strict monochrome art direction, and tunable quality profiles.

## ADR-003: Single-Pass Custom 35mm Film Shader
- **Decision**: Implement luminance enforcement, film grain, flicker, gate weave, subtle dust/scratches, vignette, and mild lens distortion in one custom `postprocessing` `Effect`.
- **Reason**: Lower GPU cost than stacking 5+ separate passes while guaranteeing a unified, restrained monochrome 35mm look (no accidental tinting).

## ADR-004: Custom GLSL Turbulent Ocean
- **Decision**: Build a radial-grid displaced ocean shader using layered directional waves, distance-from-shore intensity modulation, crest foam, shoreline foam proximity ring, and overcast Fresnel specular reflections.
- **Reason**: Avoids flat greyscale water planes while keeping draw calls to 1 mesh.

## ADR-005: Strictly Monochromatic UI & Zero Game HUD
- **Decision**: No health bars, minimaps, inventories, or colorful overlays. When inside a universe, the screen is clear except for a minimal contextual interact label when looking near an object and a subtle ESC menu to adjust quality/audio or return to the television.
- **Reason**: Directly honors the project brief and preserves psychological immersion.

## ADR-006: Content-as-Packages Registry
- **Decision**: Isolate all World 001 assets, shaders, heightmap, and audio tuning under `src/universes/lighthouse/` and expose a single `UniverseDefinition`.
- **Reason**: Pre-hackathon goal is to freeze `src/engine/` and `src/tv/` so new universes can be added rapidly during the 12-hour hackathon.

## ADR-007: Optional AABB Box Colliders Alongside Circle Colliders
- **Decision**: Add `BoxColliderXZ` (`world-engine/core/engineTypes.ts`), `ColliderBox` (`src/engine/types.ts`), `resolveBoxCollidersXZ`, and `resolveCollidersXZ` (`world-engine/systems/collision.ts`). Expose optional `boxColliders?: ColliderBox[]` on `FirstPersonController`.
- **Reason**: Validation of **World 002 — Subterra Spire** showed that approximating straight rectangular walls and doorways with closely spaced circles was imprecise. AABB colliders accurately model walls, towers, and doorway openings with zero new dependencies and zero physics engine overhead.
- **Preservation**: Existing `CircleColliderXZ` / `colliders` API was preserved unchanged so **World 001 — The Lighthouse** and cylindrical/organic props continue working without modification.
- **Stability choice**: `resolveCollidersXZ` runs 2 deterministic passes when both circle and box arrays are non-empty, preventing jitter at circle–wall junctions and ejecting out of the shallowest face if an entity starts inside a box.

## ADR-008: Strict Per-World Art Direction Isolation
- **Decision**: Document and enforce that the Messenger-inspired stylised 3D aesthetic belongs **exclusively** to **CH 03 — The White City** (`src/universes/white-city/`).
- **CH 01 — The Lighthouse**: retains its monochrome, cinematic, atmospheric identity untouched.
- **CH 02 — Subterra Spire**: retains its colourful futuristic underground identity untouched.
- **Shared infrastructure**: `src/engine/` and `world-engine/` provide only technical capabilities (rendering, camera control, collision, asset loading) with zero global style imposition.
