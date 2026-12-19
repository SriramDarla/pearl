# PEARL — Prioritised Rendering Roadmap

**Target Hardware:** Apple M1 MacBook Air (8 GB unified RAM)  
**Constraint:** Keep React + TypeScript + Three.js + R3F + Drei. **No** deferred pipeline rewrite, **no** raytracing, **no** forced global style. All upgrades are **opt-in per world**.

---

## Tier 1 — Highest Visual Impact, Lowest Cost (Do First)

| # | Improvement | Visual Benefit | Complexity | M1 Air Perf Cost | Notes |
| :- | :--- | :--- | :--- | :--- | :--- |
| 1 | **Per-world Environment Map / IBL (`PMREMGenerator` / Drei `<Environment>`)** | **Very High** — transforms wet rock, iron, glass, polished slate, and steel from flat to grounded | Low | Near-zero (computed once on mount) | Each world supplies its own neutral/overcast or multi-hue `<Lightformer>` rig. |
| 2 | **Fix Shadow Frustum & Wire Quality Tiers** | **High** — eliminates clipped shadows on large spaces (especially Subterra Spire) | Low | Low (single `1024`/`2048` shadow light) | Helper config: `shadowCameraSize`, `shadowMapSize`, `shadowBias`. |
| 3 | **Lazy-load Universe Bundles (`React.lazy` in `registry.ts`)** | Faster TV boot & lower RAM usage as Pearl grows beyond 2 channels | Low | Negative (saves memory & startup time) | Keep `WorldLoader`'s `<Suspense>` fallback minimal/black. |
| 4 | **Normal Maps + Roughness Variation helper (`world-engine/systems/`)** | **Medium-High** — crisp surface relief without extra polygons | Low-Med | Very Low | Add optional Sobel height-to-normal generator alongside `createCanvasTexture`. |

---

## Tier 2 — Signature Atmosphere & Authored Assets (Per-World Opt-In)

| # | Improvement | Visual Benefit | Complexity | M1 Air Perf Cost | Notes |
| :- | :--- | :--- | :--- | :--- | :--- |
| 5 | **Opt-in Postprocessing Presets (`mipmapBlur` Selective Bloom)** | **High** for luminous/emissive worlds (like Subterra Spire) | Low | Low-Med (half-res bloom, `luminanceThreshold > 1.0`) | Worlds explicitly opt into `<EffectComposer>` — never forced globally. |
| 6 | **GLTF/GLB Loader Recipe (with Draco & KTX2 budget)** | **Very High** — unlocks Blender-authored architecture & props (like CROSSTOWN / Messenger) | Medium | Good if budgeted (<100k tris/scene, ≤1K–2K textures) | Document Blender export checklist before adding heavy assets. |
| 7 | **GPU Vertex-Shader Particles** | **Medium** — smoother dense dust/rain/sparks with zero CPU array uploads | Low | Very Low | Replaces `attr.needsUpdate = true` loops in `useFrame`. |
| 8 | **Generic `QUALITY_PROFILES`** | Clean engine boundary (removes Lighthouse-only keys like `boulderCount` from `src/engine/types.ts`) | Low | None | Replace with neutral keys: `dpr`, `shadowMapSize`, `detailScale`, `particleScale`. |

---

## Tier 3 — Advanced / Selective (Only When a Specific World Justifies It)

| # | Improvement | Visual Benefit | Complexity | M1 Air Perf Cost | Notes |
| :- | :--- | :--- | :--- | :--- | :--- |
| 9 | **Baked Lightmaps / AO on GLTF Worlds** | **Very High** (Fantasynth/Messenger look) | Medium | Zero runtime cost | Best paired with Blender-authored interiors during post-hackathon polish. |
| 10 | **Stylized Outline / Edge Shader** | **High** for illustrated worlds (Messenger / Monolith style) | Medium | Low-Med | Strictly opt-in per world. |
| 11 | **WebGL Context-Loss Recovery & Adaptive DPR** | Better stability on 8 GB M1 Air under thermal throttling | Low-Med | Positive | Listen to `webglcontextlost` and clamp DPR dynamically if FPS drops. |

---

## Explicitly Out of Scope (Too Expensive or Unnecessary)

- **Custom Deferred Rendering Pipeline** (The Monolith Project) — huge engineering risk with little gain for Pearl's small forward-lit worlds.
- **Real-time Raytracing / SSR / Full Volumetric Fog** — heavy fill-rate & VRAM cost on 8 GB M1 Air.
- **Multi-pass Depth of Field / Motion Blur** — reduces readability and frame pacing during first-person exploration.
- **Global Shared Color Grading** — violates Pearl's strict creative-independence rule.

---

## Recommended Implementation Order (When Approved)
1. **IBL helper + Shadow frustum fix** (immediate jump in material realism on both worlds, tiny diff).
2. **Lazy-load universe chunks** + **neutral `QUALITY_PROFILES`** (cleaner memory footprint & zero type leakage).
3. **Opt-in selective Bloom** for Subterra Spire (only after manual visual check).
4. **GPU particle shader** + **height-to-normal helper** inside `world-engine/systems/`.
5. **GLTF/GLB + KTX2 asset pipeline recipe** for future hackathon worlds.
