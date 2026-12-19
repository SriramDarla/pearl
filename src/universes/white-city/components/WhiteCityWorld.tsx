import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  CITY_LAMPS,
  CITY_PLANTERS,
  CITY_TREES,
  FOUNTAIN_RADIUS,
  ISLAND_RADIUS,
  PLAZA_RADIUS,
  WALK_RADIUS,
} from '../cityLayout';
import { Mesher } from '../meshBuilder';
import { createWhiteCityTextures } from '../whiteCityTextures';

const TRIM = '#ffffff';
const WARM = '#f4f1ea';

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildTree(seed: number): THREE.BufferGeometry {
  const r = mulberry(seed * 7919);
  const m = new Mesher();
  m.add(new THREE.CylinderGeometry(0.15, 0.24, 1.7, 10), 0, 0.85, 0, { tone: '#ebe7de', ao: 0.25 });
  m.add(new THREE.SphereGeometry(1.4, 20, 14), 0, 2.9, 0, { tone: '#fcfcfa', ao: 0.1, sy: 0.92 });
  const puffs = 4;
  for (let i = 0; i < puffs; i++) {
    const a = (i / puffs) * Math.PI * 2 + r() * 0.9;
    const rad = 0.75 + r() * 0.5;
    const s = 0.7 + r() * 0.35;
    m.add(new THREE.SphereGeometry(s, 16, 12), Math.cos(a) * rad, 2.35 + r() * 0.9, Math.sin(a) * rad, {
      tone: '#f8f8f5',
      ao: 0.1,
    });
  }
  return m.build();
}

function buildLamp(): THREE.BufferGeometry {
  const m = new Mesher();
  m.add(new THREE.CylinderGeometry(0.2, 0.26, 0.3, 14), 0, 0.15, 0, { tone: TRIM, ao: 0.2 });
  m.add(new THREE.CylinderGeometry(0.06, 0.08, 2.6, 10), 0, 1.4, 0, { tone: TRIM, ao: 0.2 });
  m.add(new THREE.SphereGeometry(0.28, 16, 12), 0, 2.85, 0, { tone: '#ffffff', ao: 0 });
  m.add(new THREE.TorusGeometry(0.22, 0.05, 8, 20), 0, 2.62, 0, { rx: Math.PI / 2, tone: TRIM, ao: 0 });
  return m.build();
}

function buildPlanter(): THREE.BufferGeometry {
  const m = new Mesher();
  m.add(new THREE.CylinderGeometry(0.55, 0.42, 0.62, 18), 0, 0.31, 0, { tone: WARM, ao: 0.25 });
  m.add(new THREE.TorusGeometry(0.52, 0.07, 8, 20), 0, 0.62, 0, { rx: Math.PI / 2, tone: TRIM, ao: 0 });
  m.add(new THREE.SphereGeometry(0.62, 16, 12), 0, 1.0, 0, { tone: '#fbfbf9', ao: 0.1 });
  m.add(new THREE.SphereGeometry(0.4, 14, 10), 0.35, 1.4, 0.1, { tone: '#fbfbf9', ao: 0 });
  return m.build();
}

function buildFountain(): THREE.BufferGeometry {
  const m = new Mesher();
  const R = FOUNTAIN_RADIUS;
  m.add(new THREE.CylinderGeometry(R, R + 0.1, 0.45, 40), 0, 0.225, 0, { tone: TRIM, ao: 0.25 });
  m.add(new THREE.TorusGeometry(R - 0.1, 0.2, 12, 48), 0, 0.5, 0, { rx: Math.PI / 2, tone: TRIM, ao: 0 });
  m.add(new THREE.CylinderGeometry(R - 0.25, R - 0.25, 0.03, 40), 0, 0.47, 0, { tone: '#e4eff7', ao: 0 });
  m.add(new THREE.CylinderGeometry(0.34, 0.5, 1.3, 16), 0, 1.1, 0, { tone: TRIM, ao: 0.15 });
  m.add(new THREE.SphereGeometry(0.85, 22, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), 0, 1.85, 0, {
    sy: 0.6,
    tone: TRIM,
    ao: 0,
  });
  m.add(new THREE.SphereGeometry(0.34, 16, 12), 0, 2.4, 0, { tone: TRIM, ao: 0 });
  return m.build();
}

function buildClouds(): THREE.BufferGeometry {
  const r = mulberry(4242);
  const m = new Mesher();
  const count = 22;
  for (let i = 0; i < count; i++) {
    const low = i >= 16;
    const ang = (i / count) * Math.PI * 2 + r() * 0.4;
    const dist = low ? 55 + r() * 40 : 80 + r() * 50;
    const cy = low ? -22 + r() * 8 : -6 + r() * 24;
    const cx = Math.cos(ang) * dist;
    const cz = Math.sin(ang) * dist;
    const s = 5 + r() * 7;
    const puffs = 4 + Math.floor(r() * 3);
    for (let p = 0; p < puffs; p++) {
      const k = (p - (puffs - 1) / 2) * 0.9;
      const ps = s * (0.55 + r() * 0.35) * (1 - Math.abs(k) * 0.12);
      m.add(new THREE.SphereGeometry(1, 14, 10), cx + k * s * 0.8, cy + (r() - 0.3) * s * 0.25, cz + (r() - 0.5) * s * 0.4, {
        sx: ps * 1.15,
        sy: ps * 0.75,
        sz: ps,
        tone: '#ffffff',
        ao: 0,
      });
    }
  }
  return m.build();
}

const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const SKY_FRAG = /* glsl */ `
  varying vec3 vDir;
  void main() {
    float h = clamp(vDir.y, -0.4, 1.0);
    vec3 horizon = vec3(0.953, 0.969, 0.984);
    vec3 zenith = vec3(0.620, 0.800, 0.925);
    vec3 below = vec3(0.925, 0.945, 0.965);
    vec3 col = mix(horizon, zenith, smoothstep(0.0, 0.75, h));
    col = mix(col, below, smoothstep(0.0, -0.3, h));
    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Island diorama, plaza, fountain, round-canopy trees, lamps, planters,
 * gradient sky and soft cloud banks — all white-on-white, soft and chunky.
 */
export function WhiteCityWorld() {
  const textures = useMemo(() => createWhiteCityTextures(), []);

  const sceneryMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.9, metalness: 0 }),
    []
  );
  const groundMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f5f3ee', roughness: 1 }), []);
  const laneMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#eceff3',
        roughness: 1,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    []
  );
  const plazaMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        map: textures.pavingMap,
        roughness: 0.95,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    [textures]
  );
  const rockMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e9e7e1', roughness: 1, flatShading: true }), []);
  const cloudMat = useMemo(
    () =>
      new THREE.MeshLambertMaterial({
        color: '#ffffff',
        vertexColors: true,
        emissive: new THREE.Color('#dce6f0'),
        emissiveIntensity: 0.55,
      }),
    []
  );
  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    []
  );

  const treeGeos = useMemo(() => {
    const seeds = Array.from(new Set(CITY_TREES.map((t) => t.seed)));
    return new Map(seeds.map((s) => [s, buildTree(s)] as const));
  }, []);
  const lampGeo = useMemo(buildLamp, []);
  const planterGeo = useMemo(buildPlanter, []);
  const fountainGeo = useMemo(buildFountain, []);
  const cloudGeo = useMemo(buildClouds, []);

  useEffect(
    () => () => {
      [sceneryMat, groundMat, laneMat, plazaMat, rockMat, cloudMat, skyMat].forEach((x) => x.dispose());
      treeGeos.forEach((g) => g.dispose());
      [lampGeo, planterGeo, fountainGeo, cloudGeo].forEach((g) => g.dispose());
      textures.dispose();
    },
    [sceneryMat, groundMat, laneMat, plazaMat, rockMat, cloudMat, skyMat, treeGeos, lampGeo, planterGeo, fountainGeo, cloudGeo, textures]
  );

  const laneLen = WALK_RADIUS * 2;

  return (
    <group name="white-city-world">
      {/* sky */}
      <mesh material={skyMat} renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[320, 32, 16]} />
      </mesh>
      <mesh geometry={cloudGeo} material={cloudMat} frustumCulled={false} />

      {/* floating island: soft top, chunky lip, rocky underside */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={groundMat} receiveShadow>
        <circleGeometry args={[ISLAND_RADIUS, 72]} />
      </mesh>
      <mesh position={[0, -0.6, 0]} material={groundMat} receiveShadow>
        <cylinderGeometry args={[ISLAND_RADIUS, ISLAND_RADIUS - 0.3, 1.2, 72, 1, true]} />
      </mesh>
      <mesh position={[0, -1.2 - 13, 0]} rotation={[Math.PI, 0, 0]} material={rockMat}>
        <coneGeometry args={[ISLAND_RADIUS - 0.3, 26, 36, 3]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} material={groundMat} castShadow receiveShadow>
        <torusGeometry args={[ISLAND_RADIUS - 0.2, 0.55, 12, 96]} />
      </mesh>

      {/* lanes + plaza */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]} material={laneMat} receiveShadow>
        <planeGeometry args={[5, laneLen]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[0, 0.005, 0]} material={laneMat} receiveShadow>
        <planeGeometry args={[5, laneLen]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} material={plazaMat} receiveShadow>
        <circleGeometry args={[PLAZA_RADIUS, 64]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} material={sceneryMat} receiveShadow>
        <torusGeometry args={[PLAZA_RADIUS, 0.16, 8, 80]} />
      </mesh>

      {/* props */}
      <mesh geometry={fountainGeo} material={sceneryMat} castShadow receiveShadow />
      {CITY_TREES.map((t, i) => (
        <mesh
          key={`tree-${i}`}
          geometry={treeGeos.get(t.seed)}
          material={sceneryMat}
          position={[t.x, 0, t.z]}
          rotation={[0, t.seed * 1.7, 0]}
          scale={t.scale}
          castShadow
          receiveShadow
        />
      ))}
      {CITY_LAMPS.map(([x, z], i) => (
        <mesh key={`lamp-${i}`} geometry={lampGeo} material={sceneryMat} position={[x, 0, z]} castShadow />
      ))}
      {CITY_PLANTERS.map(([x, z], i) => (
        <mesh key={`planter-${i}`} geometry={planterGeo} material={sceneryMat} position={[x, 0, z]} castShadow receiveShadow />
      ))}
    </group>
  );
}
