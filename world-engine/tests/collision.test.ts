import assert from 'node:assert/strict';
import {
  resolveBoxCollidersXZ,
  resolveCircleCollidersXZ,
  resolveCollidersXZ,
} from '../systems/collision.ts';
import type { BoxColliderXZ, CircleColliderXZ } from '../core/engineTypes.ts';

const PLAYER_RADIUS = 0.55;

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err) {
    failed++;
    console.error(`FAIL: ${name}`);
    console.error(err);
  }
}

// 1. Player approaching a straight wall
test('1. Player approaching a straight wall is stopped at player radius', () => {
  const wall: BoxColliderXZ[] = [{ minX: -5, maxX: 5, minZ: -1, maxZ: 0, tag: 'north-wall' }];
  const res = resolveBoxCollidersXZ(0, 0.3, PLAYER_RADIUS, wall);
  assert.equal(res.collided, true);
  assert.equal(res.x, 0);
  assert.ok(Math.abs(res.z - PLAYER_RADIUS) < 1e-6, `Expected z=${PLAYER_RADIUS}, got ${res.z}`);
});

// 2. Player attempting to cross a box collider (center inside box)
test('2. Player attempting to cross a box collider is ejected out of shallowest face', () => {
  const wall: BoxColliderXZ[] = [{ minX: -5, maxX: 5, minZ: -1, maxZ: 1, tag: 'thick-wall' }];
  const res = resolveBoxCollidersXZ(0, 0.6, PLAYER_RADIUS, wall);
  assert.equal(res.collided, true);
  assert.ok(res.z >= 1 + PLAYER_RADIUS - 1e-6, `Expected z >= ${1 + PLAYER_RADIUS}, got ${res.z}`);
});

// 3. Player moving parallel to a wall slides smoothly without stopping X
test('3. Player moving parallel to a wall preserves tangential motion', () => {
  const wall: BoxColliderXZ[] = [{ minX: -5, maxX: 5, minZ: -1, maxZ: 0 }];
  const res1 = resolveBoxCollidersXZ(-2.0, 0.35, PLAYER_RADIUS, wall);
  const res2 = resolveBoxCollidersXZ(-1.0, 0.35, PLAYER_RADIUS, wall);
  assert.equal(res1.collided, true);
  assert.equal(res2.collided, true);
  assert.ok(Math.abs(res1.x - -2.0) < 1e-6);
  assert.ok(Math.abs(res2.x - -1.0) < 1e-6);
  assert.ok(Math.abs(res2.z - PLAYER_RADIUS) < 1e-6);
});

// 4. Player approaching a corner from outside
test('4. Player approaching a corner is pushed radially away from corner vertex', () => {
  const box: BoxColliderXZ[] = [{ minX: -2, maxX: 2, minZ: -2, maxZ: 2 }];
  const res = resolveBoxCollidersXZ(2.3, 2.3, PLAYER_RADIUS, box);
  assert.equal(res.collided, true);
  const dist = Math.hypot(res.x - 2, res.z - 2);
  assert.ok(Math.abs(dist - PLAYER_RADIUS) < 1e-6, `Expected distance ${PLAYER_RADIUS}, got ${dist}`);
  assert.ok(res.x > 2 && res.z > 2, 'Expected outward diagonal push');
});

// 5. Player attempting to move diagonally through a corner
test('5. Player moving diagonally through a corner cannot clip inside', () => {
  const box: BoxColliderXZ[] = [{ minX: 0, maxX: 4, minZ: 0, maxZ: 4 }];
  let x = -0.6;
  let z = -0.6;
  for (let step = 0; step < 30; step++) {
    const res = resolveBoxCollidersXZ(x + 0.1, z + 0.1, PLAYER_RADIUS, box);
    x = res.x;
    z = res.z;
    // Never allow center inside the box
    const inside = x > 0 && x < 4 && z > 0 && z < 4;
    assert.equal(inside, false, `Clipped inside at step ${step}: (${x}, ${z})`);
  }
});

// 6. Player entering through an intentionally open doorway (Archive Pavilion geometry)
test('6. Player walks cleanly through open doorway while side walls block entry', () => {
  const centerZ = -5;
  const halfW = 6;
  const halfD = 5;
  const wallHalfT = 0.35;
  const doorwayHalfW = 2.0; // 4.0m total opening (player diameter = 1.1m)

  const pavilionWalls: BoxColliderXZ[] = [
    // Left wall
    { minX: -halfW - wallHalfT, maxX: -halfW + wallHalfT, minZ: centerZ - halfD - wallHalfT, maxZ: centerZ + halfD + wallHalfT },
    // Right wall
    { minX: halfW - wallHalfT, maxX: halfW + wallHalfT, minZ: centerZ - halfD - wallHalfT, maxZ: centerZ + halfD + wallHalfT },
    // Back (north) wall
    { minX: -halfW - wallHalfT, maxX: halfW + wallHalfT, minZ: centerZ - halfD - wallHalfT, maxZ: centerZ - halfD + wallHalfT },
    // Front (south) wall — left segment
    { minX: -halfW - wallHalfT, maxX: -doorwayHalfW, minZ: centerZ + halfD - wallHalfT, maxZ: centerZ + halfD + wallHalfT },
    // Front (south) wall — right segment
    { minX: doorwayHalfW, maxX: halfW + wallHalfT, minZ: centerZ + halfD - wallHalfT, maxZ: centerZ + halfD + wallHalfT },
  ];

  // Center doorway walk-through (x = 0, z from 4 to -3)
  for (let z = 4; z >= -3; z -= 0.25) {
    const res = resolveBoxCollidersXZ(0, z, PLAYER_RADIUS, pavilionWalls);
    assert.equal(res.collided, false, `Unexpected collision in doorway at z=${z}`);
  }

  // Attempting to walk through left front wall (x = -4)
  const blocked = resolveBoxCollidersXZ(-4, centerZ + halfD + wallHalfT + 0.1, PLAYER_RADIUS, pavilionWalls);
  assert.equal(blocked.collided, true);
  assert.ok(blocked.z >= centerZ + halfD + wallHalfT + PLAYER_RADIUS - 1e-6);

  // Attempting to exit through back wall (x = 0, north)
  const blockedBack = resolveBoxCollidersXZ(0, centerZ - halfD + wallHalfT - 0.1, PLAYER_RADIUS, pavilionWalls);
  assert.equal(blockedBack.collided, true);
  assert.ok(blockedBack.z >= centerZ - halfD + wallHalfT + PLAYER_RADIUS - 1e-6);
});

// 7. Multiple overlapping or adjacent colliders
test('7. Multiple adjacent and overlapping box colliders remain stable and deterministic', () => {
  const boxes: BoxColliderXZ[] = [
    { minX: -4, maxX: 0, minZ: -1, maxZ: 1 },
    { minX: 0, maxX: 4, minZ: -1, maxZ: 1 },
    { minX: -1, maxX: 1, minZ: -1.5, maxZ: 1.5 },
  ];
  const r1 = resolveBoxCollidersXZ(0.2, 1.7, PLAYER_RADIUS, boxes);
  const r2 = resolveBoxCollidersXZ(0.2, 1.7, PLAYER_RADIUS, boxes);
  assert.equal(r1.collided, true);
  assert.deepEqual(r1, r2);
  assert.ok(r1.z >= 1.5 + PLAYER_RADIUS - 1e-6);
});

// 8. Existing circle collider behaviour preserved
test('8. Circle collider preserves exact radial push behaviour', () => {
  const circles: CircleColliderXZ[] = [{ x: 0, z: 0, radius: 2.0, tag: 'tower' }];
  const res = resolveCircleCollidersXZ(1.5, 0, PLAYER_RADIUS, circles);
  assert.equal(res.collided, true);
  assert.ok(Math.abs(res.x - (2.0 + PLAYER_RADIUS)) < 1e-6);
  assert.ok(Math.abs(res.z) < 1e-6);
});

// 9. Combined circle and AABB collision
test('9. Combined circle and AABB colliders resolve cleanly together', () => {
  const circles: CircleColliderXZ[] = [{ x: 0, z: 0, radius: 1.0, tag: 'pedestal' }];
  const boxes: BoxColliderXZ[] = [{ minX: -5, maxX: 5, minZ: 1.4, maxZ: 2.4, tag: 'wall' }];
  const res = resolveCollidersXZ(0, 1.15, PLAYER_RADIUS, circles, boxes);
  assert.equal(res.collided, true);
  // Deterministic across repeated calls
  const resRepeat = resolveCollidersXZ(0, 1.15, PLAYER_RADIUS, circles, boxes);
  assert.deepEqual(res, resRepeat);
  assert.ok(Number.isFinite(res.x) && Number.isFinite(res.z));
});

console.log(`\nCollision tests finished: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
}
