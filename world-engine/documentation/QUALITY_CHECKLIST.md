# World Engine — Repeatable Quality Checklist

Use this checklist for **every** new world, regardless of genre, colour palette, perspective, or art style.

## 1. Creative Independence
- [ ] Palette, lighting, atmosphere, architecture, audio, and narrative come strictly from **this** world's creative specification.
- [ ] No unintended carryover from The Lighthouse (no forced fog, monochrome filter, ocean, rain, or maritime props).
- [ ] Only the engine systems this world actually needs are imported.

## 2. First Impression & Composition
- [ ] Spawn pose frames a strong focal landmark or deliberate mood within the first 2–3 seconds.
- [ ] UI stays minimal and faithful to the world's visual language (no generic game HUD unless requested).

## 3. Spatial Integrity & Exploration
- [ ] Objects sit cleanly on their supporting surfaces (no floating or accidental interpenetration).
- [ ] Player/camera movement feels smooth and matches the spec's perspective and gravity.
- [ ] Boundaries and colliders prevent clipping through major structures or leaving the playable space.
- [ ] **Collider type selection:** Cylindrical/organic props use `CircleColliderXZ`; straight walls, rectangular buildings, and corridors use `BoxColliderXZ` (AABB).
- [ ] **Wall collision validation:** Player stops cleanly at `playerRadius` from straight walls and slides smoothly when moving parallel to a wall.
- [ ] **Doorway accessibility:** Every enterable opening has clear width > `2 * playerRadius` (tested via automated or manual walk-through).
- [ ] **Corner collision:** Diagonal approaches toward outer corners push outward smoothly without trapping, jittering, or clipping inside.
- [ ] **Combined collider behaviour:** Worlds mixing circles and boxes resolve cleanly with zero unexpected overlap.
- [ ] **Spawn-point collision check:** Initial spawn position is outside every circle/box collider and inside walkable bounds.

## 4. Visual Craft & Performance
- [ ] Repeated environmental elements use `InstancedMesh` (low draw calls).
- [ ] Materials respond convincingly to light (roughness/bump/emissive/custom shaders appropriate to art style).
- [ ] Quality tiers (`low` / `medium` / `high`) scale geometry, particles, shadows, and DPR.
- [ ] All manually allocated geometries, textures, and audio contexts dispose cleanly on unmount.

## 5. Audio & Persistence
- [ ] Audio starts only after a user gesture, respects mute state, and stops cleanly on exit.
- [ ] World state (if applicable) persists cleanly without network failures or background polling.

## 6. Verification Gate
- [ ] `tsc -b && vite build` passes with zero errors.
- [ ] Rendered scene visually inspected in a running browser (spawn view + exploration view + menu/exit).
- [ ] Existing worlds (including World 001 — The Lighthouse) remain untouched and functional.
