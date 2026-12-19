import type { BoxColliderXZ, CircleColliderXZ } from '../core/engineTypes';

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
 * Resolves a moving entity's XZ position (circle of radius `entityRadius`)
 * against axis-aligned rectangular bounding boxes (AABB) in the XZ plane.
 * Handles straight walls, sliding parallel movement, corners, and entities
 * starting inside a box without trapping or teleporting.
 */
export function resolveBoxCollidersXZ(
  x: number,
  z: number,
  entityRadius: number,
  colliders: readonly BoxColliderXZ[]
): { x: number; z: number; collided: boolean } {
  let outX = x;
  let outZ = z;
  let collided = false;

  for (let i = 0; i < colliders.length; i++) {
    const box = colliders[i];
    const minX = Math.min(box.minX, box.maxX);
    const maxX = Math.max(box.minX, box.maxX);
    const minZ = Math.min(box.minZ, box.maxZ);
    const maxZ = Math.max(box.minZ, box.maxZ);

    const closestX = Math.max(minX, Math.min(outX, maxX));
    const closestZ = Math.max(minZ, Math.min(outZ, maxZ));
    const dx = outX - closestX;
    const dz = outZ - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq > 1e-12) {
      // Entity center is outside the box: push along radial vector from closest point
      if (distSq < entityRadius * entityRadius) {
        const dist = Math.sqrt(distSq);
        const push = entityRadius - dist;
        outX += (dx / dist) * push;
        outZ += (dz / dist) * push;
        collided = true;
      }
    } else {
      // Entity center is inside the box: eject along shallowest penetration axis
      const distLeft = outX - minX;
      const distRight = maxX - outX;
      const distMinZ = outZ - minZ;
      const distMaxZ = maxZ - outZ;
      const minPen = Math.min(distLeft, distRight, distMinZ, distMaxZ);

      if (minPen === distLeft) {
        outX = minX - entityRadius;
      } else if (minPen === distRight) {
        outX = maxX + entityRadius;
      } else if (minPen === distMinZ) {
        outZ = minZ - entityRadius;
      } else {
        outZ = maxZ + entityRadius;
      }
      collided = true;
    }
  }

  return { x: outX, z: outZ, collided };
}

/**
 * Deterministic combined resolver for circle colliders, AABB box colliders, or both.
 * Runs two lightweight passes when both sets are non-empty so corner/adjacent
 * overlaps settle cleanly without jitter.
 */
export function resolveCollidersXZ(
  x: number,
  z: number,
  entityRadius: number,
  circleColliders: readonly CircleColliderXZ[] = [],
  boxColliders: readonly BoxColliderXZ[] = []
): { x: number; z: number; collided: boolean } {
  let outX = x;
  let outZ = z;
  let collided = false;

  const passes = circleColliders.length > 0 && boxColliders.length > 0 ? 2 : 1;
  for (let p = 0; p < passes; p++) {
    if (circleColliders.length > 0) {
      const res = resolveCircleCollidersXZ(outX, outZ, entityRadius, circleColliders);
      outX = res.x;
      outZ = res.z;
      if (res.collided) collided = true;
    }
    if (boxColliders.length > 0) {
      const res = resolveBoxCollidersXZ(outX, outZ, entityRadius, boxColliders);
      outX = res.x;
      outZ = res.z;
      if (res.collided) collided = true;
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
