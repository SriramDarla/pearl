# Pearl — Teach Me (Beginner-Friendly Guide)

This document explains how **Pearl** and **World 001 — The Lighthouse** work under the hood, in plain English.

---

## 1. The Big Idea: Engine vs. Universe Packages

Think of Pearl like a **game console with cartridges**:
- **The Console (`src/engine/` & `src/tv/`)** knows how to show the vintage CRT television, play the static transition, move a player in first person, play procedural sound, apply the black-and-white film filter, and save progress.
- **The Cartridge (`src/universes/lighthouse/`)** contains *only* what makes **The Lighthouse** unique: its island shape, stone textures, fog density, tower model, ocean waves, broadcasts, and clues.

Because of this split, adding a second universe later (Channel 02) mostly means copying the folder pattern and adding one entry in `src/engine/registry.ts`.

---

## 2. How the Terrain & Collision Stay in Sync (`heightmap.ts`)

Instead of exporting a giant 3D file for the island, Pearl uses a **math function** called `getIslandHeight(x, z)`. Give it any horizontal coordinate `(x, z)` and it returns the exact ground elevation `y`.

- The **terrain mesh** (`Terrain.tsx`) calls this function to lift every vertex of a flat grid into cliffs, causeways, and the lighthouse headland.
- **Boulders, grass, the cottage, and the lighthouse** call the same function so they rest on the ground instead of floating.
- The **ocean shader** calls it to know where the shoreline is and draw white breaking foam right around the rocks.
- The **player controller** calls it every frame so your eyes stay smoothly above the ground and you can't walk into deep water or up sheer cliffs.

---

## 3. How the Lighthouse Looks Weathered Without Image Files (`textures.ts`)

Rather than loading external `.jpg` or `.png` textures that could fail or look inconsistent, `textures.ts` paints **grayscale canvases** in memory when the world starts:
- Stone courses with dark rain streaks and mortar gaps (`masonryMap`)
- Raised/sunken surface detail (`bumpMap`) so lighting catches the edges of bricks and rocks
- Roughness variation (`roughnessMap`) so some stones catch a damp gleam while others stay chalky

Every pixel keeps `red === green === blue`, guaranteeing strict monochrome.

---

## 4. How the Ocean Animates Smoothly (`TurbulentOcean.tsx`)

The ocean is a single mesh running two small GPU programs (**shaders**):
- **Vertex shader**: adds 5 layered sine waves at different angles and speeds, stronger in open sea and calmer right near the shore, and recalculates surface normals on the fly so light glints realistically.
- **Fragment shader**: computes the **Fresnel effect** (looking straight down shows dark cold water; looking toward the horizon reflects bright overcast sky), blends white foam onto tall crests and rocky shorelines, and fades into the exact same fog density as the rest of the world.

---

## 5. How the 35mm Film Look Works (`MonochromeFilmEffect.tsx`)

After the 3D scene renders, a single **post-processing shader** processes every frame like a piece of analog film:
1. Converts RGB to true black-and-white luminance.
2. Applies a gentle contrast S-curve (rich blacks, misty highlights).
3. Adds fine moving film grain (stronger in shadows/midtones, lighter in bright fog).
4. Adds subtle exposure flicker, tiny projector gate weave, rare faint vertical scratches, and a soft edge vignette.

Everything is kept restrained so it looks like classic cinematography rather than noisy static.

---

## 6. How the Audio Works Without MP3s (`AudioEngine.ts`)

The Web Audio API generates all sound live in the browser:
- **Wind**: pink-ish noise passed through a narrow bandpass filter whose center frequency slowly rises and falls like gusts.
- **Surf**: low-pass filtered noise swelling rhythmically; gets louder as you walk closer to sea level.
- **Foghorn**: two low detuned oscillators creating that hollow maritime boom every ~16–29 seconds.
- **Footsteps**: short filtered noise bursts timed to your walking/sprinting stride — deeper thuds on wet shore rocks, crisper crunch on dry gravel.
- **Thunder**: low rumble triggered shortly after distant lightning flashes in the sky shader.

---

## 7. How the Vintage CRT Transition Works (`src/tv/`)

- `CRTTelevision.tsx` draws a live monochrome broadcast preview onto a 2D `<canvas>` inside a styled CRT bezel with scanlines and curved glass glare.
- Clicking **ENTER UNIVERSE** triggers `CRTTransition.tsx`, which plays a static/sync-collapse animation. At the exact midpoint (screen dark/static peak), React swaps the TV for the live 3D `WorldLoader`, then holds a brief ~2.8-second vista pause so you can absorb the distant lighthouse before controls unlock.

---

## 8. The Standalone World Engine (`world-engine/`)

As Pearl grows beyond **World 001 — The Lighthouse**, we want to build totally different worlds (colorful cities, underwater ruins, surreal zero-gravity spaces) **without** repeating setup work or accidentally copying the Lighthouse's style.

- **Engine (`world-engine/`) = reusable tools with zero opinions.** It holds math/noise helpers, collision resolution, a generic canvas-to-texture builder, a silent Web Audio lifecycle shell, optional creative specification types, and a small Node script (`create-world.mjs`).
- **World (`src/universes/<id>/`) = creative identity.** Everything artistic—colors, geometry, lighting, weather, sound, story, and movement rules—lives inside that world's own folder.
- **How to start a new world in 1 second:**
  ```bash
  node world-engine/generation/create-world.mjs --id neon-bazaar --name "Neon Bazaar" --channel 02
  ```
  This creates a blank starter package (`world.spec.json`, `NeonBazaarScene.tsx`, `definition.ts`) with zero AI tokens and zero Lighthouse carryover.
- **Why it saves time & tokens:** Future coding agents only need to read `world-engine/README.md`, your creative spec, and `QUALITY_CHECKLIST.md`—instead of re-reading or re-implementing Pearl's infrastructure.

---

## 9. How World 002 (Subterra Spire) Proved Creative Independence

World 002 (`src/universes/subterra-spire/`) was scaffolded with `create-world.mjs` and built as a **colorful futuristic underground city** while reusing the exact same Pearl engine:
- Reused `FirstPersonController`, `WorldLoader`, `persistence`, `createCanvasTexture`, `BaseAudioGraph`, and `mulberry32`.
- Replaced 100% of the creative layer: full-color palette, vaulted cavern dome, glowing towers, enterable Archive Pavilion with interior crystal core, turbine hum + chime audio, and **no** monochrome film shader, fog, ocean, or rain.
- Caught one real leak during testing: the vintage CRT preview screen originally hardcoded the Lighthouse silhouette. Adding an optional `previewRenderer` hook lets every channel draw its own live broadcast preview.

---

## 10. AABB Box Colliders (Walls, Rooms & Doorways)

An **AABB (Axis-Aligned Bounding Box)** is simply a flat rectangle aligned with the X and Z axes, defined by four numbers: `minX`, `maxX`, `minZ`, and `maxZ`.

- **Why we use it alongside circles:** Circles are great for round things (boulders, lighthouses, pedestals). Rectangles are much better for straight walls, square towers, and rooms.
- **How `FirstPersonController` uses it:** Every frame, the controller calls `resolveCollidersXZ(nextX, nextZ, PLAYER_RADIUS, colliders, boxColliders)`. For each box, it finds the closest point on the rectangle to the player and pushes the player outward just enough so their body radius never clips through the wall. If you walk at an angle into a wall, only the blocked direction is pushed back—so you slide smoothly along it.
- **How to define a box collider in a world:**
  ```ts
  const boxColliders: ColliderBox[] = [
    { minX: -6, maxX: 6, minZ: -10.35, maxZ: -9.65, label: 'north-wall' },
  ];
  ```
- **How to keep a doorway open:** Split the wall into **two** box colliders with a gap between them wider than twice the player radius (`PLAYER_RADIUS = 0.55`, so any gap > `1.1m` is passable; Subterra Spire's Archive Pavilion uses a `4.0m` doorway).

---

## 11. What Makes Browser 3D Look "Cinematic" (Without Killing an M1 Air)

From studying top Three.js projects (*The Monolith Project*, *Messenger*, *Fantasynth*, *HelloRacer*, *HexGL*), the biggest visual jumps usually come from **cheap tricks**, not massive polygons:
1. **Environment Maps (IBL):** Wrapping a scene in an invisible light dome (`<Environment>`) lets wet rocks, steel, glass, and slate reflect ambient sky/neon tones automatically—almost free after loading.
2. **Baked Lighting / AO:** Painting soft corner shadows into textures ahead of time costs **zero** GPU time per frame.
3. **Proper Shadow Framing:** One crisp shadow-casting light tightly fitted to your scene looks far better than five blurry or clipped ones.
4. **Selective Bloom:** Letting only *very bright* emissive surfaces (like cyan strips or crystal cores) softly bleed light adds huge sci-fi depth without washing out the frame.
5. **GPU Particles:** Moving dust/rain inside a tiny vertex shader keeps the CPU free so frames stay silky on an 8 GB M1 Air.

---

## 12. Tier 1 Rendering Improvements in Plain English

- **Shadow Frustum (`shadow-camera-*`):** A directional light casts shadows inside an invisible box. Before, Subterra Spire used Three.js's tiny default box (±5 units), so most buildings weren't casting shadows. Expanding it to ±44 units and matching `shadow-mapSize` to the quality tier makes shadows cover the whole plaza cleanly.
- **Baked-Once Environment Map (`<Environment frames={1}>`):** Think of it as an invisible studio light box made of colored panels (`<Lightformer>`). `frames={1}` photographs that box **once** when the world loads, giving metals, glass, and polished slate natural colored reflections for almost zero ongoing GPU cost.
- **Lazy-Loading (`React.lazy()`):** Instead of downloading every universe upfront, the browser now loads only the channel you actually enter (`LighthouseScene` and `SubterraSpireScene` each live in their own JS file).

---

## 13. Connected World 001 — The White City & Third-Person Camera

- **New world folder:** `src/universes/white-city/` follows the exact same World Engine cartridge pattern as the first two worlds (`world.spec.json`, `cityLayout.ts`, `WhiteCityScene.tsx`, `definition.ts`).
- **Blank white third-person character:** `ThirdPersonController.tsx` lives *inside* the White City folder so it never affects first-person worlds. It renders a smooth mannequin with an intentionally blank face and animates idle breathing, walking, running (`Shift`), turning, and jumping (`Space`) with simple math (`Math.sin`).
- **Over-the-shoulder camera:** Instead of placing the camera inside the character's head, it orbits slightly behind and right of the avatar, interpolates smoothly with `lerp()`, and marches backward against the city's AABB wall colliders so it pulls forward instead of clipping through buildings.
- **TV channel integration:** Adding `WHITE_CITY_UNIVERSE` to `src/engine/registry.ts` automatically adds **CH 03** to Pearl's CRT television, renders its custom white/pale-blue/gold preview canvas, and lazy-loads its 21 kB chunk only when entered.

---

## 14. Why CH 03 Jumped Backwards Every 2.5 Seconds (And How We Fixed It)

This is a classic React + Three.js bug:
1. Every 2.5 seconds, the controller saved your position to `App.tsx` state (`onSavePose`).
2. Saving created a **brand-new array object** `[x, y, z]`. Even with identical numbers, JavaScript considers a new array a "changed" value.
3. That new array triggered the controller's `useEffect(..., [spawn.position])`, which **ran the spawn code again** and snapped the player and camera back!

**How we fixed it:**
- Locked the starting spawn pose in a `useRef` inside `WhiteCityScene.tsx`.
- Added an `initializedRef` guard inside `ThirdPersonController.tsx` so spawn initialization runs **exactly once** when the world mounts.
- Also reused `THREE.Vector3` refs every frame (instead of creating new ones 60 times a second) and shared materials across buildings to keep frame pacing smooth on an M1 Air.

---

## 15. How Enterable Buildings Work in The White City

Instead of a single solid cube, an **enterable building** is built from separate wall slabs with gaps for doors and windows, paired with matching **hollow AABB wall colliders**:

- **Building A (West Residence):** open `+X` east doorway (`2.5m` wide), real window holes on north/south walls, ceiling slab, table + ceramic vessel, and reading bench.
- **Building B (East Multi-Level Tower):** open `-X` west doorway (`2.6m` wide), an interior staircase along the north wall climbing to `y = 3.4`, and a Level 2 balcony overlooking the courtyard.
- **Building C (Central Landmark Hall):** open south grand entrance (`3.1m` wide) and an interior rear staircase connecting straight up onto the Upper Overlook Terrace (`y = 3.2`).

To prevent the player from snapping onto the second floor while standing underneath it on the ground floor, `getCityGroundHeight(x, z, currentY)` checks the player's current height `currentY` before returning the mezzanine floor height.

---

## 16. Global Full-Viewport Fix & Subtle Material Craft

- **Why a black strip can appear under a Three.js `<Canvas>`:** If the wrapper uses `100vh` without `position: fixed; inset: 0;` and `canvas { display: block; }`, browser viewport rounding or inline-element baseline spacing can let a dark container background peek through at the bottom. Pinning `html, body, #root`, `.world-container`, and `WorldLoader` to `inset: 0; width: 100%; height: 100%;` fixes it across every world.
- **Tactile minimalism in CH 03:** Even subtle `256×256` procedural plaster grain, limestone paving lines, and soft radial AO discs underneath buildings and trees give flat white walls huge perceived polish for almost zero memory cost on an 8 GB M1 Air.


---

## CH 03 v2 — how the White City is built (beginner notes)
- **One recipe per house.** `cityLayout.ts` lists 15 `BuildingSpec`s (position, width, depth, floors, roof). Everything else is *derived*: walls, door, colliders, stair heights, ceilings.
- **Local frame trick.** Every house is designed with its door on the +Z side, then the whole group is rotated 0/90/180/270° so the door faces the plaza. `localToWorld` / `worldToLocal` convert between the two frames.
- **Walls with holes.** A wall is built from boxes: full-height piers between openings, plus a sill below and a lintel above each window. No CSG needed.
- **Why one mesh per house.** `Mesher` merges ~100 boxes/cylinders into a single geometry with vertex colours. Fewer draw calls = smooth on an M1 Air. The colours get slightly darker near the ground, a cheap painted "ambient occlusion" look.
- **Stairs.** The stair is a ramp for physics (`getCityGroundHeight`) and treads for looks. The ramp only lifts you if you are already within half a metre of it, so you can walk *under* the loft without being teleported up.
- **Camera indoors.** `getCityCeilingAt` tells the camera where the ceiling is so it never pops outside the roof.

---

## 17. Full-Screen CRT Television & Live 3D Channel Previews

Instead of drawing fake 2D pictures for each channel, the redesigned CRT interface renders **each channel's real 3D universe**:
- Only **one** lightweight `<Canvas>` (`quality="low"`, muted, paused, `introLockActive={true}`) is mounted inside the curved monochrome tube at a time, so it stays smooth on an 8 GB M1 MacBook Air.
- Pressing **PWR** collapses the phosphor line and unmounts the `<Canvas>` completely (zero idle GPU work).
- Switching channels (`CH-` / `CH+`, `01` / `02` / `03`, or arrow/number keys) triggers a brief 520ms static tear burst before settling onto the new world's live view.
- A CSS layer (`grayscale(1) contrast(1.12)` + scanlines + subtle phosphor dots + curved barrel vignette) turns the whole viewport into a close-up vintage black-and-white glass tube without changing any world's actual colors when you press **ENTER**.

---

## 18. How the Convex CRT Glass Silhouette Works

A CSS `border-radius` only rounds the four corners of a flat rectangle — real CRT tubes have **bowed edges** that bulge outward along the top, bottom, left, and right.
- We use a tiny inline SVG `<clipPath id="crt-convex-mask" clipPathUnits="objectBoundingBox">` made of **four quadratic Bézier curves** (`Q`) pushing slightly outward past the edges and curving inward to the corners.
- Because the clip path wraps the whole `.crt-tube`, it curves the **live 3D world preview**, scanlines, phosphor texture, tuning static, and OSD together at near-zero GPU cost.
- A matching SVG rim overlay adds a dark inner bevel and faint specular lip, while radial gradients brighten the central dome and darken the curved outer edges so the glass reads as physically bulging outward.

---

## 19. How the Aged Beige CRT Housing Works

Instead of a floating black box on a dark page, `.crt-viewport` is styled as **injection-molded 1980s ABS plastic**:
- A slightly desaturated beige gradient (`#c6bdaa` → `#8f8572`) avoids bright cream/yellow tones so the dark monochrome glass pops cleanly.
- Two layered CSS micro-dot textures give the surface a fine matte plastic grain, and an inset border suggests the assembled mold seam.
- Beneath the convex glass sits a thin manufactured chin (`.crt-chin`) with an embossed `PEARL · MODEL 04` badge, recessed speaker grille slots, power LED, working rotary channel knob, and physical power button.
