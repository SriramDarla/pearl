#!/usr/bin/env node
/**
 * Zero-dependency, zero-AI-token World Scaffolder for PEARL World Engine.
 *
 * Generates a brand-new, creatively blank world package under src/universes/<id>/
 * with ZERO creative inheritance from World 001 (The Lighthouse).
 *
 * Usage:
 *   node world-engine/generation/create-world.mjs --id neon-bazaar --name "Neon Bazaar" --channel 02
 *   node world-engine/generation/create-world.mjs --id dry-run --name "Dry Run" --out /tmp/dry-run
 */
import fs from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k.startsWith('--')) {
      const key = k.slice(2);
      const val = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true';
      args[key] = val;
    }
  }
  return args;
}

function toPascalCase(id) {
  return id
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join('');
}

const args = parseArgs(process.argv);
const id = (args.id || '').trim().toLowerCase();
const name = (args.name || '').trim() || id;
const channel = (args.channel || '02').padStart(2, '0');

if (!id || !/^[a-z0-9-]+$/.test(id)) {
  console.error('Error: --id is required and must match /^[a-z0-9-]+$/.');
  process.exit(1);
}

const projectRoot = process.cwd();
const outDir = args.out
  ? path.resolve(args.out)
  : path.join(projectRoot, 'src', 'universes', id);

if (fs.existsSync(outDir) && !args.force) {
  console.error(`Error: Target directory already exists: ${outDir} (use --force to overwrite)`);
  process.exit(1);
}

const pascal = toPascalCase(id);
const upperConst = id.toUpperCase().replace(/-/g, '_');

fs.mkdirSync(outDir, { recursive: true });

// 1. Blank, creatively neutral world specification
const worldSpec = {
  schemaVersion: '1.0',
  identity: {
    id,
    name,
    concept: '',
    setting: '',
    genre: '',
    coreExperience: '',
    references: [],
  },
  visualDirection: {
    colorPalette: [],
    artStyle: '',
    architectureLanguage: '',
    materials: [],
    lightingStyle: '',
    renderingStyle: '',
    environmentalEffects: [],
  },
  environment: {
    geography: '',
    terrainType: 'custom',
    structures: [],
    weather: null,
    climate: null,
    timeOfDay: null,
  },
  movement: {
    perspective: 'first-person',
    gravity: 'standard',
    mechanics: [],
    interactionTypes: [],
  },
  behaviour: {
    timeProgression: 'static',
    rules: [],
    events: [],
  },
  characters: [],
  narrative: {
    history: '',
    discoverables: [],
    mysteries: [],
  },
  audio: {
    ambient: [],
    environmental: [],
    music: [],
  },
};

fs.writeFileSync(path.join(outDir, 'world.spec.json'), JSON.stringify(worldSpec, null, 2) + '\n');

// 2. Neutral starter React Three Fiber scene (no fog, no ocean, no monochrome, no NPCs)
const sceneSource = `import type { UniverseSceneProps } from '../../engine/types';

/**
 * ${name} — neutral World Engine starter scene.
 * Replace everything inside with this world's own visual direction,
 * geometry, lighting, movement, audio, and interactions.
 */
export function ${pascal}Scene(_props: UniverseSceneProps) {
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 14, 8]} intensity={1.1} />

      {/* Placeholder origin marker — replace with world-specific environment */}
      <mesh position={[0, 1.5, -6]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#808080" />
      </mesh>
    </>
  );
}
`;

fs.writeFileSync(path.join(outDir, `${pascal}Scene.tsx`), sceneSource);

// 3. Pearl channel definition stub (no creative defaults carried from previous worlds)
const defSource = `import type { UniverseDefinition } from '../../engine/types';
import { ${pascal}Scene } from './${pascal}Scene';

export const ${upperConst}_UNIVERSE: UniverseDefinition = {
  id: '${id}',
  channel: '${channel}',
  title: '${name.toUpperCase()}',
  subtitle: 'Unconfigured World Package',
  frequency: '000.00 MHz',
  status: 'INTERMITTENT',
  yearHint: '',
  monochrome: false,
  previewSummary: 'Scaffolded with Pearl World Engine. Define creative identity in world.spec.json.',
  broadcasts: [
    {
      id: '${id}-b01',
      code: 'TX-001',
      timestamp: '00:00',
      category: 'TEST',
      headline: '${name.toUpperCase()} — CARRIER INITIALISED',
      body: 'Replace this stub with broadcasts authored specifically for ${name}.',
    },
  ],
  spawn: {
    position: [0, 1.72, 0],
    yaw: 0,
    pitch: 0,
  },
  SceneComponent: ${pascal}Scene,
};
`;

fs.writeFileSync(path.join(outDir, 'definition.ts'), defSource);

console.log(`Scaffolded blank World Engine package: ${outDir}`);
console.log('Files created: world.spec.json, ' + pascal + 'Scene.tsx, definition.ts');
console.log('Next: fill world.spec.json, build the scene, then register in src/engine/registry.ts.');
