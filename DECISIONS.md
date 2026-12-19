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
