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
