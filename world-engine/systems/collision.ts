import type { CircleColliderXZ } from '../core/engineTypes';

/**
 * Resolves a moving entity's XZ position against an array of circle colliders.
 * Pure function — no scene state, no gravity assumption, zero idle cost.
 */
export function resolveCircleCollidersXZ(
  x: number,
  z: number,
  entityRadius: number,
  colliders: readonly CircleColliderXZ[]
): { x: number; z: number; collided: boolean } {
  let outX = x;
  let outZ = z;
  let collided = false;

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    const dx = outX - c.x;
    const dz = outZ - c.z;
    const minDist = c.radius + entityRadius;
    const distSq = dx * dx + dz * dz;
    if (distSq < minDist * minDist && distSq > 1e-6) {
      const dist = Math.sqrt(distSq);
      const push = minDist - dist;
      outX += (dx / dist) * push;
      outZ += (dz / dist) * push;
      collided = true;
    }
  }

  return { x: outX, z: outZ, collided };
}

/**
 * Estimates surface slope magnitude for any height function using central differences.
 */
export function estimateSlope(
  getHeight: (x: number, z: number) => number,
  x: number,
  z: number,
  epsilon = 0.5
): number {
  const hx = (getHeight(x + epsilon, z) - getHeight(x - epsilon, z)) / (2 * epsilon);
  const hz = (getHeight(x, z + epsilon) - getHeight(x, z - epsilon)) / (2 * epsilon);
  return Math.hypot(hx, hz);
}
