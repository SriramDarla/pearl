import type { ColliderBox, ColliderCircle, InteractableItem } from '../../engine/types';

/**
 * Single source of truth for Connected World 001 — The White City (v2).
 *
 * Every building is a hollow, enterable shell described by one BuildingSpec.
 * Geometry (WhiteCityBuildings.tsx), collision, stair heights, camera ceilings
 * and interior props are all derived from the same numbers here, so the
 * visuals and the physics cannot drift apart.
 *
 * Local building frame: origin at the footprint centre, +X across the width,
 * +Z toward the DOOR (the front wall). The building group is rotated about Y
 * by `angle` so the door always faces the central plaza.
 */

// ---------------------------------------------------------------- constants
export const WALL_T = 0.4;
export const DOOR_W = 1.9;
export const DOOR_H = 2.7;
export const WIN_W = 1.0;
export const WIN_SILL = 1.1;
export const WIN_H = 1.4;
export const SLAB_DEPTH = 1.9; // mezzanine depth measured from the back inner wall
export const STAIR_W = 1.5;
export const FLOOR_H = 3.0; // storey height of two-floor buildings
export const SINGLE_CEIL = 3.8; // default ceiling of one-floor buildings
export const ISLAND_RADIUS = 47;
export const WALK_RADIUS = 43;
export const PLAZA_RADIUS = 11;

export type RoofKind = 'gable' | 'hip' | 'dome' | 'cone' | 'flat';

export interface BuildingSpec {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  floors: 1 | 2;
  /** Extra solid facade above the ceiling, before the roof starts. */
  attic: number;
  roof: RoofKind;
  roofH: number;
  /** Override for one-floor ceiling height (grand hall, tower). */
  ceil?: number;
}

export interface BuildingFrame extends BuildingSpec {
  angle: number;
  c: number;
  s: number;
  halfX: number;
  halfZ: number;
  ceilY: number;
  wallH: number;
  floorH: number;
  /** Local z of the mezzanine's front edge / stair top (floors === 2). */
  stairTopZ: number;
  /** Local z of the stair bottom (floors === 2). */
  stairBottomZ: number;
  /** Local x range of the stair strip (floors === 2). */
  stairMinX: number;
  stairMaxX: number;
}

const TABLE: Record<number, [number, number]> = {
  0: [1, 0],
  1: [0, 1],
  2: [-1, 0],
  3: [0, -1],
};

function derive(spec: BuildingSpec): BuildingFrame {
  // Door faces the plaza centre along the dominant axis.
  let rot: number;
  if (Math.abs(spec.x) > Math.abs(spec.z)) rot = spec.x < 0 ? 1 : 3;
  else rot = spec.z < 0 ? 0 : 2;
  const angle = rot === 0 ? 0 : rot === 1 ? Math.PI / 2 : rot === 2 ? Math.PI : -Math.PI / 2;
  const [c, s] = TABLE[rot];
  const odd = rot === 1 || rot === 3;

  const floorH = FLOOR_H;
  const ceilY = spec.floors === 2 ? FLOOR_H * 2 : spec.ceil ?? SINGLE_CEIL;
  const stairTopZ = -spec.d / 2 + WALL_T + SLAB_DEPTH;
  const stairBottomZ = spec.d / 2 - WALL_T - 0.9;
  const stairMinX = -spec.w / 2 + WALL_T;

  return {
    ...spec,
    angle,
    c,
    s,
    halfX: odd ? spec.d / 2 : spec.w / 2,
    halfZ: odd ? spec.w / 2 : spec.d / 2,
    ceilY,
    wallH: ceilY + spec.attic,
    floorH,
    stairTopZ,
    stairBottomZ,
    stairMinX,
    stairMaxX: stairMinX + STAIR_W,
  };
}

// ---------------------------------------------------------------- buildings
const SPECS: BuildingSpec[] = [
  // ring around the plaza — doors always face the fountain
  { id: 'round-table-house', x: -20, z: 12, w: 8, d: 10, floors: 2, attic: 0.6, roof: 'gable', roofH: 2.6 },
  { id: 'dome-house', x: 20, z: 12, w: 8, d: 10, floors: 2, attic: 0, roof: 'dome', roofH: 3.0 },
  { id: 'west-cottage', x: -20, z: -8, w: 8, d: 9, floors: 1, attic: 1.2, roof: 'hip', roofH: 2.4 },
  { id: 'east-tall-house', x: 20, z: -8, w: 9, d: 10, floors: 2, attic: 1.8, roof: 'hip', roofH: 3.2 },
  { id: 'north-west-house', x: -8, z: -22, w: 9, d: 11, floors: 2, attic: 1.4, roof: 'gable', roofH: 2.8 },
  { id: 'north-east-dome', x: 9, z: -22, w: 10, d: 10, floors: 2, attic: 0.8, roof: 'dome', roofH: 3.4 },
  { id: 'grand-hall', x: 0, z: -37, w: 14, d: 9, floors: 1, attic: 2.2, roof: 'gable', roofH: 3.6, ceil: 5.2 },
  { id: 'south-west-shop', x: -9, z: 25, w: 9, d: 8, floors: 1, attic: 1.0, roof: 'hip', roofH: 2.2 },
  { id: 'south-east-shop', x: 10, z: 25, w: 8, d: 8, floors: 1, attic: 1.4, roof: 'gable', roofH: 2.4 },
  { id: 'west-round-tower', x: -31, z: 0, w: 8, d: 8, floors: 1, attic: 3.0, roof: 'cone', roofH: 5.0, ceil: 4.6 },
  { id: 'east-hip-house', x: 31, z: 2, w: 8, d: 9, floors: 1, attic: 1.6, roof: 'hip', roofH: 2.6 },
  { id: 'north-west-tower', x: -30, z: -22, w: 8, d: 10, floors: 2, attic: 2.4, roof: 'cone', roofH: 5.5 },
  { id: 'north-east-tower', x: 30, z: -22, w: 8, d: 10, floors: 2, attic: 1.6, roof: 'dome', roofH: 3.4 },
  { id: 'far-west-cottage', x: -30, z: 22, w: 7, d: 7, floors: 1, attic: 0.6, roof: 'gable', roofH: 2.2 },
  { id: 'far-east-flat', x: 30, z: 22, w: 7, d: 7, floors: 1, attic: 1.0, roof: 'flat', roofH: 0 },
];

export const CITY_BUILDINGS: BuildingFrame[] = SPECS.map(derive);

// ------------------------------------------------------------ frame helpers
export function localToWorld(b: BuildingFrame, lx: number, lz: number): [number, number] {
  return [b.x + lx * b.c + lz * b.s, b.z - lx * b.s + lz * b.c];
}

export function worldToLocal(b: BuildingFrame, wx: number, wz: number): [number, number] {
  const dx = wx - b.x;
  const dz = wz - b.z;
  return [dx * b.c - dz * b.s, dx * b.s + dz * b.c];
}

function localBoxToWorld(
  b: BuildingFrame,
  minX: number,
  maxX: number,
  minZ: number,
  maxZ: number,
  label: string
): ColliderBox {
  const a = localToWorld(b, minX, minZ);
  const c2 = localToWorld(b, maxX, maxZ);
  return {
    minX: Math.min(a[0], c2[0]),
    maxX: Math.max(a[0], c2[0]),
    minZ: Math.min(a[1], c2[1]),
    maxZ: Math.max(a[1], c2[1]),
    label,
  };
}

// ----------------------------------------------------------- interior props
export interface InteriorProps {
  tableX: number;
  tableZ: number;
  stools: [number, number][];
  shelfX: number;
  shelfZ: number;
}

export function interiorProps(b: BuildingFrame): InteriorProps {
  const tableX = b.w / 2 - 1.9;
  const tableZ = 0.3;
  return {
    tableX,
    tableZ,
    stools: [
      [tableX - 1.05, tableZ],
      [tableX, tableZ - 1.05],
    ],
    shelfX: b.w / 2 - WALL_T - 0.3,
    shelfZ: -b.d / 2 + WALL_T + 1.2,
  };
}

// ------------------------------------------------------------- ground / sky
export function getCityGroundHeight(x: number, z: number, currentY = 0): number {
  for (let i = 0; i < CITY_BUILDINGS.length; i++) {
    const b = CITY_BUILDINGS[i];
    if (b.floors !== 2) continue;
    if (Math.abs(x - b.x) > b.halfX || Math.abs(z - b.z) > b.halfZ) continue;
    const [lx, lz] = worldToLocal(b, x, z);
    const inner = lx >= -b.w / 2 + WALL_T && lx <= b.w / 2 - WALL_T;

    // Mezzanine slab (only when already up there — never snap players upward from below)
    if (inner && lz >= -b.d / 2 + WALL_T && lz <= b.stairTopZ) {
      if (currentY >= b.floorH - 1.0) return b.floorH;
      continue;
    }

    // Open-stringer stair strip rising toward the slab
    if (lx >= b.stairMinX && lx <= b.stairMaxX && lz >= b.stairTopZ && lz <= b.stairBottomZ) {
      const t = (b.stairBottomZ - lz) / (b.stairBottomZ - b.stairTopZ);
      const rampH = Math.max(0, Math.min(b.floorH, t * b.floorH));
      if (currentY >= rampH - 0.5) return rampH;
    }
  }
  return 0;
}

/**
 * Ceiling height above the avatar when indoors, otherwise Infinity.
 * Used only to keep the third-person camera from poking through roofs.
 */
export function getCityCeilingAt(x: number, z: number, y: number): number {
  for (let i = 0; i < CITY_BUILDINGS.length; i++) {
    const b = CITY_BUILDINGS[i];
    if (Math.abs(x - b.x) > b.halfX || Math.abs(z - b.z) > b.halfZ) continue;
    const [lx, lz] = worldToLocal(b, x, z);
    if (Math.abs(lx) > b.w / 2 - WALL_T || lz < -b.d / 2 + WALL_T || lz > b.d / 2 - WALL_T) continue;
    if (b.floors === 2 && lz <= b.stairTopZ && y < b.floorH - 0.3) return b.floorH;
    return b.ceilY;
  }
  return Infinity;
}

export function isCityWalkable(x: number, z: number): boolean {
  return x * x + z * z <= WALK_RADIUS * WALK_RADIUS;
}

// --------------------------------------------------------------- scenery
export interface TreeSpec {
  x: number;
  z: number;
  scale: number;
  seed: number;
}

export const CITY_TREES: TreeSpec[] = [
  { x: -8.5, z: 6, scale: 1.0, seed: 1 },
  { x: 8.5, z: 6, scale: 1.1, seed: 2 },
  { x: -8.5, z: -6, scale: 0.95, seed: 3 },
  { x: 8.5, z: -6, scale: 1.05, seed: 4 },
  { x: -12, z: -12, scale: 1.2, seed: 5 },
  { x: 12, z: -12, scale: 1.0, seed: 6 },
  { x: -12, z: 14, scale: 1.1, seed: 7 },
  { x: 13, z: 15, scale: 0.9, seed: 8 },
];

export const CITY_LAMPS: [number, number][] = [
  [-5.5, 8],
  [5.5, 8],
  [-5.5, -8],
  [5.5, -8],
  [-3, 18],
  [3, 18],
];

export const CITY_PLANTERS: [number, number][] = [
  [-4, 12],
  [4, 12],
  [-14, 0],
  [14, 0],
  [-3, -14],
  [3, -14],
];

export const FOUNTAIN_RADIUS = 2.4;

// ------------------------------------------------------------ interactables
function propWorld(id: string, lx: number, lz: number): [number, number] {
  const b = CITY_BUILDINGS.find((q) => q.id === id)!;
  return localToWorld(b, lx, lz);
}

function slabCentreWorld(id: string): [number, number, number] {
  const b = CITY_BUILDINGS.find((q) => q.id === id)!;
  const [wx, wz] = localToWorld(b, 0, -b.d / 2 + WALL_T + SLAB_DEPTH / 2);
  return [wx, b.floorH + 1.0, wz];
}

function tableNote(id: string, label: string, title: string, body: string): InteractableItem {
  const b = CITY_BUILDINGS.find((q) => q.id === id)!;
  const p = interiorProps(b);
  const [wx, wz] = propWorld(id, p.tableX, p.tableZ);
  return { id: `${id}-table`, position: [wx, 1.0, wz], radius: 3.0, label, noteTitle: title, noteBody: body };
}

export const CITY_INTERACTABLES: InteractableItem[] = [
  {
    id: 'plaza-fountain',
    position: [0, 1.0, 0],
    radius: 4.8,
    label: 'Look at the Fountain',
    noteTitle: 'THE WHITE CITY — PLAZA',
    noteBody:
      'Every door in this town faces the fountain, and every door is open. Nothing here has been painted yet. The walls are waiting for whoever walks in first.',
  },
  tableNote(
    'round-table-house',
    'Sit at the Round Table',
    'HOUSE OF THE ROUND TABLE',
    'Two stools, one table, a rug the colour of milk. There is a stair along the left wall that goes up to a small loft with nothing in it yet.'
  ),
  tableNote(
    'west-cottage',
    'Look Around the Cottage',
    'WEST COTTAGE',
    'A single quiet room with a tall ceiling. The windows have no glass. The light comes in the same way it does everywhere here: softly, from no particular direction.'
  ),
  {
    id: 'dome-loft',
    position: slabCentreWorld('north-east-dome'),
    radius: 3.4,
    label: 'Stand in the Loft',
    noteTitle: 'NORTH-EAST DOME — LOFT',
    noteBody:
      'From up here the room below looks like a model of a room. Somewhere above you the dome curves over, round and smooth like the inside of an egg.',
  },
  {
    id: 'grand-hall-floor',
    position: [0, 1.0, -36],
    radius: 5.2,
    label: 'Stand in the Grand Hall',
    noteTitle: 'THE GRAND HALL',
    noteBody:
      'The biggest room in town, and the emptiest. Your footsteps are the only sound it has ever heard. Whatever belongs here, nobody has decided yet.',
  },
  {
    id: 'tower-loft',
    position: slabCentreWorld('north-west-tower'),
    radius: 3.4,
    label: 'Climb the Tower Stair',
    noteTitle: 'NORTH-WEST TOWER — UPPER FLOOR',
    noteBody:
      'Fourteen steps up, no handrail. The whole plaza is visible through the open windows: a ring of white houses and a white fountain with nothing written on any of them.',
  },
];

// --------------------------------------------------------------- colliders
export function buildCityBoxColliders(): ColliderBox[] {
  const boxes: ColliderBox[] = [];

  for (const b of CITY_BUILDINGS) {
    const hw = b.w / 2;
    const hd = b.d / 2;
    const dw = DOOR_W / 2;
    boxes.push(
      localBoxToWorld(b, -hw, hw, -hd, -hd + WALL_T, `${b.id}-back`),
      localBoxToWorld(b, -hw, -hw + WALL_T, -hd, hd, `${b.id}-left`),
      localBoxToWorld(b, hw - WALL_T, hw, -hd, hd, `${b.id}-right`),
      localBoxToWorld(b, -hw, -dw, hd - WALL_T, hd, `${b.id}-front-l`),
      localBoxToWorld(b, dw, hw, hd - WALL_T, hd, `${b.id}-front-r`)
    );
    const p = interiorProps(b);
    boxes.push(
      localBoxToWorld(b, p.shelfX - 0.25, p.shelfX + 0.25, p.shelfZ - 1.0, p.shelfZ + 1.0, `${b.id}-shelf`)
    );
  }

  return boxes;
}

export function buildCityCircleColliders(): ColliderCircle[] {
  const circles: ColliderCircle[] = [
    { x: 0, z: 0, radius: FOUNTAIN_RADIUS + 0.2, label: 'fountain' },
    ...CITY_TREES.map((t, i) => ({ x: t.x, z: t.z, radius: 0.4, label: `tree-${i}` })),
    ...CITY_LAMPS.map(([x, z], i) => ({ x, z, radius: 0.22, label: `lamp-${i}` })),
    ...CITY_PLANTERS.map(([x, z], i) => ({ x, z, radius: 0.65, label: `planter-${i}` })),
  ];

  for (const b of CITY_BUILDINGS) {
    const p = interiorProps(b);
    const [tx, tz] = localToWorld(b, p.tableX, p.tableZ);
    circles.push({ x: tx, z: tz, radius: 0.7, label: `${b.id}-table` });
    p.stools.forEach(([sx, sz], i) => {
      const [wx, wz] = localToWorld(b, sx, sz);
      circles.push({ x: wx, z: wz, radius: 0.3, label: `${b.id}-stool-${i}` });
    });
  }

  return circles;
}
