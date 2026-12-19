import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { fbm2D, mulberry32 } from '../../../engine/simulation';
import type { ColliderCircle } from '../../../engine/types';
import { COTTAGE_POS, LIGHTHOUSE_POS, getIslandHeight, getTerrainSlope } from '../heightmap';
import type { MonochromeTextureSet } from '../textures';

interface CoastalDetailsProps {
  boulderCount: number;
  stoneCount: number;
  grassCount: number;
  textures: MonochromeTextureSet;
  onCollidersReady?: (colliders: ColliderCircle[]) => void;
}

function buildOrganicRockGeometry(seed: number, detail = 3, ySquash = 0.72): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n1 = fbm2D(v.x * 1.4 + seed, v.z * 1.4 - seed, 4, 2.1, 0.5, seed);
    const n2 = fbm2D(v.y * 2.1 - seed, v.x * 2.1 + seed, 3, 2.0, 0.5, seed + 19);
    const disp = 0.78 + n1 * 0.28 + n2 * 0.14;
    v.multiplyScalar(disp);
    v.y *= ySquash;
    // Slight angular cleavage planes for maritime basalt
    if (v.y < -0.25) v.y *= 0.85;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildSeaStackGeometry(seed: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.42, 1.15, 1, 16, 12);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const angle = Math.atan2(v.z, v.x);
    const heightT = v.y + 0.5;
    const ridge = fbm2D(Math.cos(angle) * 2.2 + seed, heightT * 3.1, 4, 2.0, 0.5, seed);
    const taper = 1 - heightT * 0.35;
    v.x *= Math.max(0.25, 0.82 + ridge * 0.45) * taper;
    v.z *= Math.max(0.25, 0.82 + ridge * 0.42) * taper;
    if (heightT > 0.92) {
      v.y += fbm2D(v.x * 2, v.z * 2, 2, 2.0, 0.5, seed + 41) * 0.14;
    }
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function CoastalDetails({
  boulderCount,
  stoneCount,
  grassCount,
  textures,
  onCollidersReady,
}: CoastalDetailsProps) {
  const boulderRef = useRef<THREE.InstancedMesh>(null);
  const stoneRef = useRef<THREE.InstancedMesh>(null);
  const grassRef = useRef<THREE.InstancedMesh>(null);
  const stackRef = useRef<THREE.InstancedMesh>(null);

  const boulderGeo = useMemo(() => buildOrganicRockGeometry(73, 3, 0.68), []);
  const stoneGeo = useMemo(() => buildOrganicRockGeometry(149, 2, 0.55), []);
  const stackGeo = useMemo(() => buildSeaStackGeometry(311), []);

  const grassGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(0.09, 0.72, 1, 3);
    geo.translate(0, 0.36, 0);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = y / 0.72;
      // Taper tip & gentle wind bend
      pos.setX(i, pos.getX(i) * (1 - t * 0.92) + t * t * 0.08);
      pos.setZ(i, t * t * 0.14);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Deterministic placement of boulders, stones, sea stacks, and grass
  const placement = useMemo(() => {
    const rand = mulberry32(1919);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    const boulderMatrices: THREE.Matrix4[] = [];
    const boulderColors: THREE.Color[] = [];
    const colliders: ColliderCircle[] = [];

    // Deliberate foreground framing boulders near spawn (kept clear of center sightline!)
    const heroBoulders: Array<[number, number, number, number]> = [
      [-6.2, 8.2, 2.35, 1.45],
      [9.4, 6.8, 2.1, 1.25],
      [-11.8, -4.5, 3.1, 2.0],
      [11.5, -12.0, 2.8, 1.9],
      [-14.5, -24.0, 3.4, 2.3],
      [10.2, -32.0, 2.9, 1.85],
    ];

    for (const [bx, bz, sx, sy] of heroBoulders) {
      const by = getIslandHeight(bx, bz);
      dummy.position.set(bx, by + sy * 0.18, bz);
      dummy.rotation.set(rand() * 0.25, rand() * Math.PI * 2, rand() * 0.25);
      dummy.scale.set(sx, sy, sx * (0.85 + rand() * 0.3));
      dummy.updateMatrix();
      boulderMatrices.push(dummy.matrix.clone());
      const lum = 0.13 + rand() * 0.09;
      boulderColors.push(color.setRGB(lum, lum, lum).clone());
      colliders.push({ x: bx, z: bz, radius: sx * 0.78, label: 'boulder' });
    }

    let attempts = 0;
    while (boulderMatrices.length < boulderCount && attempts < boulderCount * 14) {
      attempts++;
      const x = (rand() - 0.5) * 95;
      const z = -95 + rand() * 126;
      const h = getIslandHeight(x, z);
      if (h < -0.6 || h > 9.0) continue;

      // Keep spawn area and center path open
      if (Math.hypot(x - 2.5, z - 14) < 6.5) continue;
      if (Math.hypot(x - LIGHTHOUSE_POS[0], z - LIGHTHOUSE_POS[1]) < 11.5) continue;
      if (Math.hypot(x - COTTAGE_POS[0], z - COTTAGE_POS[1]) < 7.5) continue;

      const spineT = Math.max(0, Math.min(1, (16 - z) / 84));
      const spineCenterX = Math.sin(spineT * Math.PI) * -7.5 + 1.5 * (1 - spineT);
      if (z > -62 && z < 16 && Math.abs(x - spineCenterX) < 3.6) continue;

      const sx = 0.75 + rand() * 2.15;
      const sy = sx * (0.48 + rand() * 0.42);
      const sz = sx * (0.72 + rand() * 0.48);

      dummy.position.set(x, h + sy * 0.12 - 0.15, z);
      dummy.rotation.set((rand() - 0.5) * 0.45, rand() * Math.PI * 2, (rand() - 0.5) * 0.45);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      boulderMatrices.push(dummy.matrix.clone());

      const isWet = h < 1.9;
      const lum = isWet ? 0.08 + rand() * 0.06 : 0.16 + rand() * 0.14;
      boulderColors.push(color.setRGB(lum, lum, lum).clone());

      if (sx > 1.45) {
        colliders.push({ x, z, radius: sx * 0.72, label: 'boulder' });
      }
    }

    // Small shingle stones & gravel clusters
    const stoneMatrices: THREE.Matrix4[] = [];
    const stoneColors: THREE.Color[] = [];
    attempts = 0;
    while (stoneMatrices.length < stoneCount && attempts < stoneCount * 8) {
      attempts++;
      const x = (rand() - 0.5) * 76;
      const z = -88 + rand() * 116;
      const h = getIslandHeight(x, z);
      if (h < 0.25 || h > 9.2) continue;
      if (Math.hypot(x - LIGHTHOUSE_POS[0], z - LIGHTHOUSE_POS[1]) < 6.0) continue;

      const s = 0.14 + rand() * 0.42;
      dummy.position.set(x, h - 0.03, z);
      dummy.rotation.set(rand() * 0.6, rand() * Math.PI * 2, rand() * 0.6);
      dummy.scale.set(s * (0.8 + rand() * 0.5), s * 0.6, s * (0.8 + rand() * 0.5));
      dummy.updateMatrix();
      stoneMatrices.push(dummy.matrix.clone());

      const lum = 0.12 + rand() * 0.22;
      stoneColors.push(color.setRGB(lum, lum, lum).clone());
    }

    // Sparse wind-swept coastal grass tufts on upper dry ridges
    const grassBases: Array<{ x: number; y: number; z: number; rot: number; scale: number; phase: number }> = [];
    attempts = 0;
    while (grassBases.length < grassCount && attempts < grassCount * 10) {
      attempts++;
      const x = (rand() - 0.5) * 70;
      const z = -85 + rand() * 108;
      const h = getIslandHeight(x, z);
      if (h < 2.2 || h > 9.0) continue;
      if (getTerrainSlope(x, z) > 0.72) continue;
      if (Math.hypot(x - LIGHTHOUSE_POS[0], z - LIGHTHOUSE_POS[1]) < 7.8) continue;
      if (Math.hypot(x - COTTAGE_POS[0], z - COTTAGE_POS[1]) < 5.8) continue;

      // Cluster grass lightly using fBm mask
      if (fbm2D(x * 0.18, z * 0.18, 2, 2.0, 0.5, 555) < -0.18) continue;

      grassBases.push({
        x,
        y: h - 0.04,
        z,
        rot: rand() * Math.PI * 2,
        scale: 0.6 + rand() * 0.9,
        phase: rand() * Math.PI * 2,
      });
    }

    // Distant jagged sea stacks rising out of the misty ocean
    const stackSpecs: Array<[number, number, number, number]> = [
      [-68, -96, 10, 26],
      [-52, -118, 12, 34],
      [64, -108, 11, 29],
      [82, -74, 9, 22],
      [-86, -42, 14, 30],
      [48, -142, 15, 38],
      [-28, -152, 13, 31],
      [-74, 24, 9, 18],
      [70, 18, 10, 20],
    ];
    const stackMatrices: THREE.Matrix4[] = stackSpecs.map(([sx, sz, rad, h]) => {
      dummy.position.set(sx, h * 0.34 - 3.5, sz);
      dummy.rotation.set(0, rand() * Math.PI * 2, (rand() - 0.5) * 0.08);
      dummy.scale.set(rad, h, rad * (0.78 + rand() * 0.38));
      dummy.updateMatrix();
      return dummy.matrix.clone();
    });

    return {
      boulderMatrices,
      boulderColors,
      stoneMatrices,
      stoneColors,
      grassBases,
      stackMatrices,
      colliders,
    };
  }, [boulderCount, grassCount, stoneCount]);

  // Populate static instanced meshes and publish colliders
  useEffect(() => {
    if (boulderRef.current) {
      placement.boulderMatrices.forEach((m, i) => {
        boulderRef.current!.setMatrixAt(i, m);
        boulderRef.current!.setColorAt(i, placement.boulderColors[i]);
      });
      boulderRef.current.instanceMatrix.needsUpdate = true;
      if (boulderRef.current.instanceColor) boulderRef.current.instanceColor.needsUpdate = true;
    }

    if (stoneRef.current) {
      placement.stoneMatrices.forEach((m, i) => {
        stoneRef.current!.setMatrixAt(i, m);
        stoneRef.current!.setColorAt(i, placement.stoneColors[i]);
      });
      stoneRef.current.instanceMatrix.needsUpdate = true;
      if (stoneRef.current.instanceColor) stoneRef.current.instanceColor.needsUpdate = true;
    }

    if (stackRef.current) {
      placement.stackMatrices.forEach((m, i) => {
        stackRef.current!.setMatrixAt(i, m);
      });
      stackRef.current.instanceMatrix.needsUpdate = true;
    }

    onCollidersReady?.(placement.colliders);
  }, [onCollidersReady, placement]);

  // Dispose geometries cleanly
  useEffect(() => {
    return () => {
      boulderGeo.dispose();
      stoneGeo.dispose();
      stackGeo.dispose();
      grassGeo.dispose();
    };
  }, [boulderGeo, grassGeo, stackGeo, stoneGeo]);

  // Animate coarse coastal grass swaying in constant Atlantic wind
  const grassDummy = useMemo(() => new THREE.Object3D(), []);
  useFrame((state) => {
    if (!grassRef.current) return;
    const t = state.clock.elapsedTime;
    const arr = placement.grassBases;
    for (let i = 0; i < arr.length; i++) {
      const g = arr[i];
      const gust = Math.sin(t * 2.1 + g.phase + g.x * 0.14) * 0.22 + 0.3;
      grassDummy.position.set(g.x, g.y, g.z);
      grassDummy.rotation.set(gust * 0.5, g.rot, gust);
      grassDummy.scale.setScalar(g.scale);
      grassDummy.updateMatrix();
      grassRef.current.setMatrixAt(i, grassDummy.matrix);
    }
    grassRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="coastal-details">
      <instancedMesh
        ref={boulderRef}
        args={[boulderGeo, undefined, placement.boulderMatrices.length]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          map={textures.rockMap}
          bumpMap={textures.rockBump}
          bumpScale={0.22}
          roughness={0.78}
          metalness={0.1}
        />
      </instancedMesh>

      <instancedMesh
        ref={stoneRef}
        args={[stoneGeo, undefined, placement.stoneMatrices.length]}
        receiveShadow
      >
        <meshStandardMaterial
          map={textures.rockMap}
          roughness={0.88}
          metalness={0.05}
        />
      </instancedMesh>

      <instancedMesh
        ref={stackRef}
        args={[stackGeo, undefined, placement.stackMatrices.length]}
        castShadow
      >
        <meshStandardMaterial
          color="#242424"
          map={textures.rockMap}
          bumpMap={textures.rockBump}
          bumpScale={0.35}
          roughness={0.94}
          metalness={0.04}
        />
      </instancedMesh>

      <instancedMesh
        ref={grassRef}
        args={[grassGeo, undefined, placement.grassBases.length]}
      >
        <meshStandardMaterial
          color="#464646"
          roughness={0.92}
          side={THREE.DoubleSide}
        />
      </instancedMesh>
    </group>
  );
}
