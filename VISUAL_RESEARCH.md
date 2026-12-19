# PEARL — Visual Quality Research & Rendering Benchmark

**Date:** 2026-12-19  
**Target Hardware:** Apple M1 MacBook Air (8 GB unified RAM, 7/8-core GPU)  
**Scope:** Research & audit only. No existing world or engine code was modified.

---

## 0. Methodology & Verification Limitations

Live interactive WebGL inspection of the external reference sites could **not** be performed inside this environment (no attached remote Chrome DevTools session). All findings below come from published technical breakdowns, open-source repositories, and official showcase descriptions. Where a specific rendering detail is **inferred rather than directly verified from source/screenshots**, it is explicitly marked **[Assumed / Unverified]**.

---

## 1. Reference Analysis

### 1.1 The Monolith Project — `https://themonolithproject.net/`
- **Documented stack:** Three.js, React Three Fiber, custom GLSL shaders, GSAP scroll choreography (by Ethan Chiu, Fabian Tjoe-A-On, Kehan Fan).
- **Geometry & modelling:** Multi-chapter sci-fi scenes using lazy-loaded GLTF assets and progressive streaming.
- **Materials & lighting:** **Custom deferred rendering pipeline** (Geometry pass into intermediate buffers → screen-space Lighting pass) enabling many lights without per-mesh forward shading overhead.
- **Effects & postprocessing:** Composable GLSL transition shaders morphing 2D ink sketches into PBR 3D surfaces; stylized outlines, chromatic aberration, and film grain.
- **Animation:** GPU-driven particle systems (avoiding CPU GC spikes) and scroll-linked spline camera paths.
- **Performance:** Adaptive scaling (resolution, postprocessing passes, particle density) and scene unloading between chapters.
- **Unverified assumptions:** Exact shadow map resolution, G-buffer precision, and texture compression format (KTX2/Draco) were not inspectable from source.

### 1.2 CROSSTOWN — `https://clipcade.com/threejs-games/`
- **Documented stack:** Blender-authored assets exported to Three.js (by Matt Shumer), featured on Clipcade.
- **Geometry & modelling:** Large-scale urban block preview (Manhattan / Flatiron district) authored in Blender rather than pure primitive boxes.
- **Core lesson:** Recognizable silhouettes, varied building heights/cornices, and street-level scale cues from dedicated 3D modelling dramatically outperform raw `BoxGeometry` cities.
- **Unverified assumptions:** Specific material setup, shadow configuration, texture atlas sizes, and postprocessing stack could not be verified directly without inspecting the live build.

### 1.3 Valley Ride — `https://clipcade.com/threejs-games/`
- **Documented stack:** Three.js stylized downhill/exploration experience featured on Clipcade.
- **Core lesson:** Clean visual hierarchy, curated color palette, and smooth camera framing carry atmosphere more effectively than high polygon counts.
- **Unverified assumptions:** Terrain chunking strategy, fog implementation, shadow technique, and postprocessing passes were not publicly documented in retrievable sources.

### 1.4 Messenger — `https://messenger.abeto.co/`
- **Documented stack:** Three.js / WebGL by studio Abeto (Vicente Lucendo & Michael Sungaila).
- **Geometry & modelling:** Compact curved miniature planet wrapped with tightly optimized GLTF/GLB assets (houses, shops, characters).
- **Textures & materials:** Stylized/flat/toon-leaning shading with curated muted palettes and subtle low-intensity film grain / dithering to eliminate sterile gradients and color banding.
- **Effects:** Hand-drawn "imperfect" inked borders (custom normal/depth edge-detection or vertex-displaced outline shaders with time-based micro-jitter **[Assumed / Unverified]** for exact implementation).
- **Lighting & performance:** Baked lighting rather than expensive dynamic shadows/volumetrics; heavy focus on art direction restraint so it runs smoothly on both desktop and mobile.
- **Key takeaway for Pearl:** Restraint + strong baked/stylized lighting + texture grain beats heavy real-time FX bloat every time on an 8 GB M1 Air.

### 1.5 Fantasynth — `https://helloenjoy.com/`
- **Documented stack:** Three.js + WebVR/audio-reactive pipeline (HelloEnjoy / Carlos Ulloa).
- **Lighting & textures:** Unwrapped **baked lightmaps** and **tiled texture atlases** to minimize draw calls and avoid expensive real-time fragment lighting.
- **Animation:** Cue-marker timeline synchronization against the master audio clock (paired with `Howler.js`) driving procedural geometry morphing/spawning.
- **Postprocessing:** Selective glow/bloom on emissives, depth-of-field / motion-blur cues **[Assumed / Unverified for exact pass list per version]**.
- **Key takeaway for Pearl:** Pre-baked AO/lightmaps and atlas packing give cinematic richness at almost zero GPU cost.

### 1.6 HelloRacer — `https://helloenjoy.com/`
- **Documented stack:** Early raw WebGL (custom matrix math) focusing on high-fidelity automotive rendering.
- **Materials & lighting:** Environment-map reflections and crisp specular response selling metallic/painted surfaces without complex raytracing.
- **Key takeaway for Pearl:** **Image-Based Lighting (IBL / environment maps)** is one of the highest-impact upgrades missing from Pearl today — it transforms metals, wet rock, glass, and polished slate immediately.

### 1.7 HexGL — `https://hexgl.bkcore.com/`
- **Documented stack:** Open-source Three.js (`EffectComposer`, `RenderPass`, `BloomPass`, `ShaderPass`) by Thibaut Despoulain (BKcore).
- **Lighting & materials:** Custom environment-mapped ship materials catching bright neon strips; additive billboard particle shaders for trails/sparks.
- **Postprocessing:** Half-res / scaled render targets feeding separable Gaussian **Bloom** (luminance extraction → H/V blur → additive blend), vignette, and color grading.
- **Key takeaway for Pearl:** A single **selective Bloom** pass (half-resolution, luminance threshold > 1.0) on opt-in worlds like Subterra Spire gives huge sci-fi depth without taxing M1 GPU fill-rate.

---

## 2. Audit of Pearl's Existing Rendering Pipeline

Inspected files: `package.json`, `src/engine/world/WorldLoader.tsx`, `src/engine/types.ts`, `src/engine/effects/MonochromeFilmEffect.tsx`, `src/universes/lighthouse/LighthouseScene.tsx`, `src/universes/subterra-spire/SubterraSpireScene.tsx`.

| Pipeline Stage | Current Implementation | Bottleneck / Gap |
| :--- | :--- | :--- |
| **Renderer** | R3F `<Canvas shadows="percentage" dpr={profile.dpr} gl={{ antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.0 }}>` | Solid baseline. No WebGL context-loss recovery handler; `multisampling={0}` in `EffectComposer` disables AA on CH 01 post-processed buffer. |
| **Environment Maps / IBL** | **None.** Zero `<Environment>` or `PMREMGenerator` usage in either world. | **#1 biggest missing visual multiplier.** Wet rocks, iron railings, lantern glass, polished slate plaza, and metallic towers have no environment reflections and look flat in shadow. |
| **Lighting** | `hemisphereLight` + `ambientLight` + 2 `directionalLight`s + small `pointLight`s. | Lighthouse uses 1 shadow-casting directional light (`[-65..65]` ortho frustum). Subterra Spire uses a default shadow-casting directional light (small default frustum ±5 units — misses most towers/plaza!). |
| **Shadows** | PCFShadowMap (`shadows="percentage"`), `1024`/`2048` on Lighthouse, default `512` on Subterra Spire. | No soft contact shadows or baked AO. No quality-tier shadow sizing wired into Subterra Spire. |
| **Materials** | `meshStandardMaterial` with procedural canvas albedo/bump/roughness maps (Lighthouse) and albedo/emissive maps (Subterra Spire). | No normal maps (bump maps look weaker than tangent-space normal maps), no AO maps, no clearcoat/physical glass, no subtle roughness maps on Subterra Spire floor. |
| **Assets & Geometry** | 100% procedural Three.js primitives & custom heightmap/instancing. Zero GLTF/GLB loader pipeline, zero Draco/KTX2 compression. | Fast load & zero broken URLs, **but** Subterra Spire's megablocks read as simple boxes rather than authored silhouettes (compare CROSSTOWN / Messenger). |
| **Postprocessing** | CH 01 uses `EffectComposer` with single-pass `MonochromeFilmEffect`. CH 02 uses **zero** postprocessing. | No opt-in selective **Bloom** (emissive strips/crystal core in CH 02 don't glow), no reusable world-configurable grading/vignette/grain primitives. |
| **Atmosphere / Fog** | CH 01: `fogExp2` + drifting mist planes + GLSL sky/ocean shaders. CH 02: none (intentionally clear), rising dust motes. | Good creative separation. Subterra Spire motes update on CPU (`attr.needsUpdate = true` every frame) — minor cost now, better on GPU if count grows. |
| **Quality Profiles** | `QUALITY_PROFILES` mixes Lighthouse-specific keys (`oceanSegments`, `boulderCount`, `stoneCount`, `grassCount`, `rainCount`) into global `src/engine/types.ts`. | Engine leakage at the type level (Subterra Spire had to repurpose `profile.rainCount` for dust motes). |
| **Lazy Loading** | `src/engine/registry.ts` statically imports both universes into one **1.09 MB** bundle (`index-*.js`). | Both worlds' code & textures load eagerly on startup. Splitting via `React.lazy()` keeps startup fast as Pearl adds channels. |

---

## 3. Pearl vs. Reference Benchmark

| Technique | Status in Pearl | Visual Impact | M1 Air (8 GB) Feasibility |
| :--- | :--- | :--- | :--- |
| ACES Filmic Tone Mapping | **Supported** | High | Free |
| Instancing (`InstancedMesh`) | **Supported** (CH 01) | High | Excellent |
| Custom GLSL Atmosphere / Water Shaders | **Supported** (CH 01) | High | Good |
| Single-Pass Film Postprocessing | **Supported** (CH 01) | High | Good |
| **IBL / Procedural Environment Maps** | **Missing** | **Very High** | **Excellent (baked once via PMREM)** |
| **Per-World Shadow Frustum + Tier Sizing** | **Partial** (broken default on CH 02) | **High** | **Good (1 shadow light, `1024`/`2048`)** |
| **Opt-in Selective Bloom (mipmapBlur)** | **Missing** | **High** (emissive worlds) | **Good (half-res)** |
| **GLTF/GLB Asset Loader + Draco/KTX2** | **Missing** | **Very High** (auth. geometry) | **Good (strict poly/tex budgets)** |
| **Normal Maps + Roughness Variation** | **Partial** (bump only) | **Medium-High** | **Excellent** |
| **GPU Particle Motion (vertex shader)** | **Missing** (CPU loops) | **Medium** | **Excellent** |
| **Lazy-Loaded World Bundles** | **Missing** (single 1.09 MB chunk) | **UX / Memory** | **Excellent** |
| Baked Lightmaps / AO | **Missing** | **Very High** (for GLTF) | **Excellent (zero runtime cost)** |
| Deferred Rendering Pipeline | **Missing** | High (many lights) | **Overkill / Too complex** for Pearl v0.x |
| Real-time Raytracing / SSR / Volumetric Fog | **Missing** | Medium-High | **Too expensive** for 8 GB M1 Air |
| Heavy Multi-Pass DoF + Motion Blur | **Missing** | Medium | **Skip** (hurts readability & FPS) |

---

## 4. Creative Independence Note

Every rendering capability above must remain **opt-in per world**:
- **World 001 (The Lighthouse)** owns its monochrome shader, fog, overcast lighting, and ocean.
- **World 002 (Subterra Spire)** owns its full-color palette, artificial lights, cavern dome, and (future opt-in) bloom/reflections.
- No global LUT, fog, grain, or bloom may ever be forced inside `WorldLoader.tsx`.
