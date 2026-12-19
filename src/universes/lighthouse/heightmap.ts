import { clamp, fbm2D, ridgedNoise2D, smoothstep } from '../../engine/simulation';

/**
 * Deterministic spatial definition for World 001 — The Lighthouse.
 * All terrain, ocean foam, instanced rocks, grass, colliders, and player
 * spawn derive from these exact functions so nothing ever floats or clips.
 */

export const LIGHTHOUSE_POS: [number, number] = [0, -68];
export const COTTAGE_POS: [number, number] = [-9.2, -64.5];
export const WORLD_RADIUS = 135;

function dist2(ax: number, az: number, bx: number, bz: number): number {
  return Math.hypot(ax - bx, az - bz);
}

/**
 * Signed island distance / mask (higher = solid headland, <= 0 = seabed).
 */
export function getIslandHeight(x: number, z: number): number {
  // Primary headland supporting the lighthouse & keeper's cottage
  const dHead = dist2(x, z, LIGHTHOUSE_POS[0], LIGHTHOUSE_POS[1]);
  const headWarp = fbm2D(x * 0.022, z * 0.022, 4, 2.0, 0.5, 17) * 9.5;
  const headMask = 1 - smoothstep(14, 38, dHead + headWarp * 0.55);

  // Southern rocky arrival coast where the player spawns
  const dCoast = Math.hypot((x - 1) * 0.82, (z - 12) * 0.95);
  const coastWarp = fbm2D(x * 0.03 + 7, z * 0.03 - 3, 4, 2.0, 0.5, 29) * 8.0;
  const coastMask = 1 - smoothstep(11, 31, dCoast + coastWarp * 0.6);

  // Winding rocky causeway / spine connecting the landing coast to the headland
  // Curves gently westward in the middle for dramatic leading lines
  const spineT = clamp((16 - z) / 84, 0, 1);
  const spineCenterX = Math.sin(spineT * Math.PI) * -7.5 + 1.5 * (1 - spineT);
  const dSpine = Math.abs(x - spineCenterX);
  const spineInside = z > -72 && z < 20;
  const spineMask = spineInside
    ? (1 - smoothstep(6.5, 19.5, dSpine + fbm2D(x * 0.05, z * 0.05, 3, 2.0, 0.5, 51) * 3.5)) *
      smoothstep(-74, -60, z) *
      (1 - smoothstep(13, 24, z))
    : 0;

  // Flanking western cliff outcrop for silhouette framing
  const dWest = dist2(x, z, -30, -28);
  const westMask = (1 - smoothstep(6, 20, dWest + fbm2D(x * 0.04, z * 0.04, 3, 2.0, 0.5, 73) * 4.0)) * 0.72;

  // Combine land masses smoothly
  const landMask = Math.max(headMask, coastMask, spineMask, westMask);

  // Multi-scale rocky relief
  const macro = fbm2D(x * 0.018, z * 0.018, 5, 2.02, 0.5, 101) * 3.2;
  const ridge = ridgedNoise2D(x * 0.045, z * 0.045, 4, 2.05, 0.48, 211) * 2.1;
  const micro = fbm2D(x * 0.14, z * 0.14, 3, 2.1, 0.45, 307) * 0.48;

  // Base elevation rising from deep seabed (-8.5m) up to headland (+8.6m)
  let h = -8.5 + landMask * 13.8;

  // Extra lift on the lighthouse headland for dramatic vertical silhouette
  h += headMask * 3.9;

  // Lift along western cliff
  h += westMask * 4.2;

  // Apply rocky relief strongest above seabed
  const reliefWeight = smoothstep(0.08, 0.75, landMask);
  h += (macro + ridge * 0.75 + micro) * reliefWeight;

  // Flatten lighthouse & cottage plateau cleanly for architectural grounding
  const plateauBlend = 1 - smoothstep(8.5, 17.5, dHead);
  const cottageBlend = 1 - smoothstep(5.5, 11.5, dist2(x, z, COTTAGE_POS[0], COTTAGE_POS[1]));
  const flatBlend = Math.max(plateauBlend, cottageBlend * 0.85);
  h = h * (1 - flatBlend) + 8.35 * flatBlend;

  // Gentle landing pocket around player spawn (2.5, 14) for clean framing
  const spawnDist = dist2(x, z, 2.5, 14);
  const spawnBlend = 1 - smoothstep(3.5, 9.5, spawnDist);
  h = h * (1 - spawnBlend) + 2.45 * spawnBlend;

  // Subtle carved path along the spine so walking feels intentional
  if (spineInside) {
    const pathBlend = (1 - smoothstep(1.3, 3.8, dSpine)) * smoothstep(0.5, 2.0, h);
    h = h - pathBlend * 0.28;
  }

  return h;
}

export function getTerrainSlope(x: number, z: number): number {
  const e = 0.6;
  const hx = (getIslandHeight(x + e, z) - getIslandHeight(x - e, z)) / (2 * e);
  const hz = (getIslandHeight(x, z + e) - getIslandHeight(x, z - e)) / (2 * e);
  return Math.hypot(hx, hz);
}

export function isWalkablePoint(x: number, z: number): boolean {
  if (Math.hypot(x, z) > 105) return false;
  const h = getIslandHeight(x, z);
  if (h < 0.45) return false; // Stay above turbulent surf
  const slope = getTerrainSlope(x, z);
  return slope < 1.25;
}

export function getShoreProximity(x: number, z: number): number {
  const h = getIslandHeight(x, z);
  return clamp(1 - (h - 0.3) / 7.5, 0, 1);
}

export function isWetRock(x: number, z: number): boolean {
  return getIslandHeight(x, z) < 1.85;
}
