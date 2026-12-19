# PEARL World Engine

A standalone, creatively neutral framework for building distinct, high-quality, explorable 3D worlds for **Pearl** (and any compatible host).

> **Core Rule — Technical Reuse, Zero Creative Inheritance**
> The engine shares *engineering capabilities* (rendering host contracts, movement, collision, deterministic noise, texture utilities, audio lifecycle, persistence, scaffolding). It never imposes the Lighthouse's palette, weather, fog, ocean, architecture, audio mood, or narrative on future worlds.

## Quick Start (Zero AI Tokens)

Scaffold a new, isolated, creatively blank world:

```bash
node world-engine/generation/create-world.mjs --id <world-id> --name "<World Name>" --channel 02
```

By default, this creates `src/universes/<world-id>/` with:
- `world.spec.json` — blank creative specification (you define every creative choice)
- `definition.ts` — Pearl channel metadata & broadcast stubs
- `Scene.tsx` — neutral starter scene (no fog, no ocean, no monochrome filter, no NPCs)

Nothing runs in the background. When the engine isn't invoked, it simply sits on disk.

## Directory Map

| Path | Purpose |
| :--- | :--- |
| `core/` | Optional creative spec schema, technical lifecycle interfaces, deterministic math/noise |
| `systems/` | Opt-in technical helpers (collision, generic canvas textures, Web Audio base graph, storage) |
| `templates/` | Blank creative spec sheet, JSON schema, and neutral starter world template |
| `generation/` | Zero-dependency Node scaffolder (`create-world.mjs`) |
| `adapters/` | Opt-in bridges for Pearl's CRT TV and future FastAPI/SQLite/LLM backends |
| `documentation/` | Concise technical benchmark (World 001), QA checklist, and token/effort log |

## For AI Coding Agents (Token-Saving Entry Point)

When asked to build a new world:
1. **Read only** `world-engine/README.md`, the user's `world.spec.json` (or prompt), and `world-engine/documentation/QUALITY_CHECKLIST.md`.
2. **Do not** reread or copy `src/universes/lighthouse/` for creative decisions.
3. Run `node world-engine/generation/create-world.mjs` to scaffold the folder.
4. Import only the opt-in utilities you actually need from `world-engine/systems/` or `src/engine/`.
5. Do not touch `src/universes/lighthouse/` or modify engine internals unless explicitly asked.
