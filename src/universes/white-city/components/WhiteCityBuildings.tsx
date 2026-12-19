import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  CITY_BUILDINGS,
  DOOR_H,
  DOOR_W,
  SLAB_DEPTH,
  STAIR_W,
  WALL_T,
  WIN_H,
  WIN_SILL,
  WIN_W,
  interiorProps,
  type BuildingFrame,
} from '../cityLayout';
import { Mesher } from '../meshBuilder';

/**
 * Messenger-style chunky, rounded, soft-shaded miniature houses — but every one
 * is a blank white canvas and every one can be walked into.
 * Each building = ONE merged mesh (one draw call) with baked ground-AO vertex colours.
 */

interface Opening {
  c: number;
  w: number;
  y0: number;
  y1: number;
}

interface WallDef {
  axis: 'x' | 'z';
  /** Centre line of the wall slab (local coordinate on the thin axis). */
  fixed: number;
  /** Exterior face coordinate on the thin axis. */
  face: number;
  /** +1 / -1 direction pointing out of the building. */
  out: 1 | -1;
  /** Length of the wall along its run. */
  len: number;
}

const INTERIOR = '#fefefd';
const TRIM = '#ffffff';
const FAUX = '#dfe4ea';

const TONES = ['#fbfaf7', '#f8f7f3', '#fcfbf9', '#f6f7f8'];
const ROOF_TONES = ['#f2f0ea', '#eef1f4', '#f4f2ed'];

function hash(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Evenly spaced window centres; the door wall gets a symmetric pair either side of the door. */
function windowCentres(len: number, doorWall: boolean): number[] {
  const spacing = 2.9;
  const out: number[] = [];
  if (doorWall) {
    for (let c = DOOR_W / 2 + 1.0; c + WIN_W / 2 + 0.5 <= len / 2; c += spacing) out.push(-c, c);
    return out;
  }
  const n = Math.max(0, Math.floor((len - 2.6) / spacing) + 1);
  for (let i = 0; i < n; i++) out.push((i - (n - 1) / 2) * spacing);
  return out;
}

function windowRows(b: BuildingFrame): [number, number][] {
  if (b.floors === 2) return [[WIN_SILL, WIN_SILL + WIN_H], [b.floorH + 1.0, b.floorH + 1.0 + WIN_H]];
  const rows: [number, number][] = [[WIN_SILL, WIN_SILL + WIN_H]];
  if (b.ceilY >= 4.5) rows.push([3.1, 3.1 + 1.2]);
  return rows;
}

function addWallPieces(m: Mesher, wall: WallDef, H: number, openings: Opening[], tone: string) {
  const piece = (u0: number, u1: number, y0: number, y1: number) => {
    if (u1 - u0 < 0.001 || y1 - y0 < 0.001) return;
    const u = (u0 + u1) / 2;
    const y = (y0 + y1) / 2;
    if (wall.axis === 'x') m.box(u1 - u0, y1 - y0, WALL_T, u, y, wall.fixed, { tone, ao: 0.22 });
    else m.box(WALL_T, y1 - y0, u1 - u0, wall.fixed, y, u, { tone, ao: 0.22 });
  };

  // group openings by column so stacked window rows cut one tidy column each
  const columns = new Map<number, Opening[]>();
  for (const op of openings) {
    const key = Math.round(op.c * 1000);
    columns.set(key, [...(columns.get(key) ?? []), op]);
  }
  const cols = [...columns.values()].sort((a, b) => a[0].c - b[0].c);

  let cursor = -wall.len / 2;
  for (const col of cols) {
    const rows = [...col].sort((a, b) => a.y0 - b.y0);
    const lo = rows[0].c - rows[0].w / 2;
    const hi = rows[0].c + rows[0].w / 2;
    piece(cursor, lo, 0, H);
    let y = 0;
    for (const r of rows) {
      piece(lo, hi, y, r.y0);
      y = r.y1;
    }
    piece(lo, hi, y, H);
    cursor = hi;
  }
  piece(cursor, wall.len / 2, 0, H);
}

/** Place a box relative to a wall: u along the wall, y up, depth d outward from the exterior face. */
function wallBox(m: Mesher, wall: WallDef, u: number, y: number, depth: number, su: number, sy: number, sd: number, tone: string, ao = 0.15) {
  const t = wall.face + wall.out * depth;
  if (wall.axis === 'x') m.box(su, sy, sd, u, y, t, { tone, ao });
  else m.box(sd, sy, su, t, y, u, { tone, ao });
}

function addFrame(m: Mesher, wall: WallDef, c: number, w: number, y0: number, y1: number) {
  const h = y1 - y0;
  const ym = (y0 + y1) / 2;
  wallBox(m, wall, c, y1 + 0.09, 0.06, w + 0.34, 0.18, 0.14, TRIM); // lintel
  wallBox(m, wall, c, y0 - 0.08, 0.14, w + 0.5, 0.16, 0.34, TRIM); // chunky sill
  wallBox(m, wall, c - w / 2 - 0.08, ym, 0.04, 0.16, h + 0.02, 0.1, TRIM);
  wallBox(m, wall, c + w / 2 + 0.08, ym, 0.04, 0.16, h + 0.02, 0.1, TRIM);
}

function addRoof(m: Mesher, b: BuildingFrame, tone: string) {
  const ov = 0.55;
  const base = b.wallH + 0.05;
  const rh = b.roofH;

  const terrace = () => {
    m.box(b.w + 0.5, 0.36, b.d + 0.5, 0, b.wallH + 0.13, 0, { tone: TRIM, ao: 0 });
  };

  switch (b.roof) {
    case 'gable': {
      const W = b.w + ov * 2;
      const hd = b.d / 2 + ov;
      const shape = new THREE.Shape();
      shape.moveTo(-hd + 0.1, 0);
      shape.lineTo(hd - 0.1, 0);
      shape.lineTo(0, rh);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: W - 0.2,
        bevelEnabled: true,
        bevelThickness: 0.1,
        bevelSize: 0.1,
        bevelSegments: 2,
        curveSegments: 1,
      });
      geo.translate(0, 0, -(W - 0.2) / 2);
      m.add(geo, 0, base, 0, { ry: Math.PI / 2, tone, ao: 0 });
      // ridge cap
      m.add(new THREE.CylinderGeometry(0.17, 0.17, W + 0.1, 10), 0, base + rh, 0, { rz: Math.PI / 2, tone: TRIM, ao: 0 });
      break;
    }
    case 'hip': {
      const geo = new THREE.ConeGeometry(1, rh, 4, 1, false);
      m.add(geo, 0, base + rh / 2, 0, {
        ry: Math.PI / 4,
        sx: (b.w + ov * 2) / Math.SQRT2,
        sz: (b.d + ov * 2) / Math.SQRT2,
        tone,
        ao: 0,
      });
      m.add(new THREE.SphereGeometry(0.2, 12, 8), 0, base + rh + 0.05, 0, { tone: TRIM, ao: 0 });
      break;
    }
    case 'dome': {
      terrace();
      const top = b.wallH + 0.31;
      m.add(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), 0, top, 0, {
        sx: b.w / 2 - 0.3,
        sy: rh,
        sz: b.d / 2 - 0.3,
        tone,
        ao: 0,
      });
      m.add(new THREE.SphereGeometry(0.24, 12, 10), 0, top + rh + 0.1, 0, { tone: TRIM, ao: 0 });
      break;
    }
    case 'cone': {
      terrace();
      const top = b.wallH + 0.31;
      const r = Math.min(b.w, b.d) / 2 + 0.2;
      m.add(new THREE.ConeGeometry(1, rh, 24, 1, false), 0, top + rh / 2, 0, { sx: r, sz: r, tone, ao: 0 });
      m.add(new THREE.SphereGeometry(0.22, 12, 10), 0, top + rh + 0.05, 0, { tone: TRIM, ao: 0 });
      break;
    }
    case 'flat': {
      terrace();
      const y = b.wallH + 0.31 + 0.25;
      const hw = b.w / 2 + 0.1;
      const hd = b.d / 2 + 0.1;
      m.box(b.w + 0.5, 0.5, 0.28, 0, y, -hd - 0.05, { tone: TRIM, ao: 0 });
      m.box(b.w + 0.5, 0.5, 0.28, 0, y, hd + 0.05, { tone: TRIM, ao: 0 });
      m.box(0.28, 0.5, b.d + 0.5, -hw - 0.05, y, 0, { tone: TRIM, ao: 0 });
      m.box(0.28, 0.5, b.d + 0.5, hw + 0.05, y, 0, { tone: TRIM, ao: 0 });
      m.add(new THREE.CylinderGeometry(0.4, 0.45, 1.1, 14), b.w / 4, y + 0.55, -b.d / 4, { tone: TRIM, ao: 0 });
      break;
    }
  }
}

export function buildBuildingGeometry(b: BuildingFrame): THREE.BufferGeometry {
  const m = new Mesher();
  const h = hash(b.id);
  const tone = TONES[h % TONES.length];
  const roofTone = ROOF_TONES[(h >> 3) % ROOF_TONES.length];
  const hw = b.w / 2;
  const hd = b.d / 2;
  const t = WALL_T;
  const H = b.wallH;

  const walls: Record<'back' | 'front' | 'left' | 'right', WallDef> = {
    back: { axis: 'x', fixed: -hd + t / 2, face: -hd, out: -1, len: b.w - 2 * t },
    front: { axis: 'x', fixed: hd - t / 2, face: hd, out: 1, len: b.w - 2 * t },
    left: { axis: 'z', fixed: -hw + t / 2, face: -hw, out: -1, len: b.d },
    right: { axis: 'z', fixed: hw - t / 2, face: hw, out: 1, len: b.d },
  };

  const rows = windowRows(b);
  const opsFor = (wall: WallDef, doorWall: boolean): Opening[] => {
    const ops: Opening[] = [];
    if (doorWall) ops.push({ c: 0, w: DOOR_W, y0: 0, y1: DOOR_H });
    for (const c of windowCentres(wall.len, doorWall)) {
      for (const [y0, y1] of rows) ops.push({ c, w: WIN_W, y0, y1 });
    }
    return ops;
  };

  // walls with real openings (doorway + glassless windows)
  (Object.keys(walls) as (keyof typeof walls)[]).forEach((k) => {
    const wall = walls[k];
    const ops = opsFor(wall, k === 'front');
    addWallPieces(m, wall, H, ops, tone);
    for (const op of ops) {
      if (k === 'front' && op.y0 === 0) continue; // door gets its own trim below
      addFrame(m, wall, op.c, op.w, op.y0, op.y1);
    }
    // faux attic windows (solid wall behind them) so tall facades still read as storeys
    if (b.attic >= 1.7) {
      for (const c of windowCentres(wall.len, false)) {
        const y = b.ceilY + b.attic / 2 + 0.1;
        wallBox(m, wall, c, y, 0.02, WIN_W, 1.0, 0.06, FAUX, 0.05);
        addFrame(m, wall, c, WIN_W, y - 0.5, y + 0.5);
      }
    }
  });

  // door trim: chunky jambs + a little rounded awning
  const doorWall = walls.front;
  wallBox(m, doorWall, -DOOR_W / 2 - 0.13, DOOR_H / 2, 0.08, 0.26, DOOR_H, 0.2, TRIM);
  wallBox(m, doorWall, DOOR_W / 2 + 0.13, DOOR_H / 2, 0.08, 0.26, DOOR_H, 0.2, TRIM);
  wallBox(m, doorWall, 0, DOOR_H + 0.18, 0.35, DOOR_W + 0.9, 0.22, 0.8, TRIM);

  // chunky round corner pillars + cornice band
  const pillarGeo = () => new THREE.CylinderGeometry(0.3, 0.33, H, 14);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.add(pillarGeo(), sx * hw, H / 2, sz * hd, { tone: TRIM, ao: 0.2 });
  m.box(b.w + 0.5, 0.32, b.d + 0.5, 0, H - 0.04, 0, { tone: TRIM, ao: 0 });

  // ceiling slab seals the interior
  m.box(b.w - 2 * t, 0.3, b.d - 2 * t, 0, b.ceilY + 0.15, 0, { tone: INTERIOR, ao: 0 });

  // ---- interior ----
  const p = interiorProps(b);
  m.add(new THREE.CylinderGeometry(1.7, 1.7, 0.03, 32), 0, 0.015, 0.5, { tone: '#eef3f7', ao: 0 }); // rug
  // table + stools
  m.add(new THREE.CylinderGeometry(0.62, 0.62, 0.07, 24), p.tableX, 0.78, p.tableZ, { tone: '#f4f1ea', ao: 0.1 });
  m.add(new THREE.CylinderGeometry(0.1, 0.16, 0.75, 12), p.tableX, 0.375, p.tableZ, { tone: '#f4f1ea', ao: 0.1 });
  for (const [sx, sz] of p.stools) {
    m.add(new THREE.CylinderGeometry(0.29, 0.25, 0.46, 14), sx, 0.23, sz, { tone: '#f4f1ea', ao: 0.1 });
  }
  // shelf along the right wall
  m.box(0.5, 1.9, 2.0, p.shelfX, 0.95, p.shelfZ, { tone: '#f6f4ee', ao: 0.1 });
  for (const sy of [0.5, 1.0, 1.5]) m.box(0.54, 0.06, 2.0, p.shelfX - 0.02, sy, p.shelfZ, { tone: '#e9e6de', ao: 0 });
  // pendant lamp
  m.add(new THREE.CylinderGeometry(0.015, 0.015, 1.0, 5), 0, b.ceilY - 0.5, 0.5, { tone: '#d6d9de', ao: 0 });
  m.add(new THREE.SphereGeometry(0.24, 14, 10), 0, b.ceilY - 1.05, 0.5, { tone: '#ffffff', ao: 0 });

  // ---- mezzanine + open-stringer stair (two-floor buildings) ----
  if (b.floors === 2) {
    const slabZ = -hd + t + SLAB_DEPTH / 2;
    m.box(b.w - 2 * t, 0.28, SLAB_DEPTH, 0, b.floorH - 0.14, slabZ, { tone: INTERIOR, ao: 0 });
    m.add(new THREE.CylinderGeometry(0.85, 0.85, 0.03, 28), 0.9, b.floorH + 0.015, slabZ, { tone: '#eef3f7', ao: 0 });

    const n = 14;
    const run = b.stairBottomZ - b.stairTopZ;
    const stepD = run / n;
    const cx = (b.stairMinX + b.stairMaxX) / 2;
    for (let i = 0; i < n; i++) {
      const zc = b.stairBottomZ - (i + 0.5) * stepD;
      const topY = (b.floorH * (i + 0.5)) / n;
      m.box(STAIR_W, 0.14, stepD + 0.04, cx, topY - 0.07, zc, { tone: '#f6f4ee', ao: 0 });
    }
    const theta = Math.atan2(b.floorH, run);
    const len = Math.hypot(b.floorH, run);
    m.box(0.14, 0.34, len, b.stairMaxX - 0.07, b.floorH / 2 - 0.2, (b.stairTopZ + b.stairBottomZ) / 2, {
      rx: theta,
      tone: '#f6f4ee',
      ao: 0,
    });
  }

  addRoof(m, b, roofTone);
  return m.build();
}

export function WhiteCityBuildings() {
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        vertexColors: true,
        roughness: 0.92,
        metalness: 0,
      }),
    []
  );

  const geometries = useMemo(() => CITY_BUILDINGS.map((b) => buildBuildingGeometry(b)), []);

  useEffect(
    () => () => {
      material.dispose();
      geometries.forEach((g) => g.dispose());
    },
    [material, geometries]
  );

  return (
    <group name="white-city-buildings">
      {CITY_BUILDINGS.map((b, i) => (
        <mesh
          key={b.id}
          geometry={geometries[i]}
          material={material}
          position={[b.x, 0, b.z]}
          rotation={[0, b.angle, 0]}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
}
