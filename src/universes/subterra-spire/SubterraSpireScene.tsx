import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { mulberry32 } from '../../../world-engine/core/math';
import { FirstPersonController } from '../../engine/player/FirstPersonController';
import {
  QUALITY_PROFILES,
  type ColliderBox,
  type ColliderCircle,
  type InteractableItem,
  type UniverseSceneProps,
} from '../../engine/types';
import { SubterraAudio } from './subterraAudio';
import { createSubterraTextures } from './subterraTextures';

const PAVILION_CENTER_Z = -5;
const PAVILION_HALF_W = 6;
const PAVILION_HALF_D = 5;

const INTERACTABLES: InteractableItem[] = [
  {
    id: 'waypoint-kiosk',
    position: [-4.4, 1.35, 13.5],
    radius: 3.8,
    label: 'Read Transit Notice',
    noteTitle: 'LEVEL -14 · CIVIC TRANSIT KIOSK',
    noteBody:
      'Welcome to Subterra Spire. Geothermal output nominal at 94.2%. The Archive Pavilion directly ahead is open to all residents. Surface lift remains suspended until outer storm telemetry clears.',
  },
  {
    id: 'hydroponic-terminal',
    position: [12.4, 1.25, 4.2],
    radius: 3.8,
    label: 'Inspect Hydroponic Terminal',
    noteTitle: 'TERRACE EAST · OXYGEN YIELD LOG',
    noteBody:
      'Full-spectrum growth arrays running emerald-cyan cycle. Algae bioreactor reserves stand at 118% capacity. Technician note: "Warm vents along the south wall kept the canopy blooming all winter."',
  },
  {
    id: 'archive-core',
    position: [0, 1.5, PAVILION_CENTER_Z - 1.2],
    radius: 3.8,
    label: 'Access Archive Data Core',
    noteTitle: 'STRATA REPORT 14-C — ARCHIVE PAVILION',
    noteBody:
      'Deep-band relay arrays recorded a repeating acoustic carrier on Channel 01 that does not match any subterranean tunnel geometry: low wind, breaking salt water, and a brass horn every twenty seconds. Engineering recommends keeping both channels isolated.',
  },
];

// Flat interior plaza height query (no terrain heightmap needed)
const getFlatFloor = () => 0;
const isInsideCavern = (x: number, z: number) => Math.hypot(x, z) < 42;

/**
 * World 002 — Subterra Spire
 * Rich, colorful futuristic underground cavern city built using Pearl's World Engine.
 * Zero monochrome filter, zero fog, zero ocean, zero Lighthouse carryover.
 */
export function SubterraSpireScene({
  quality,
  audioEnabled,
  muted,
  paused,
  introLockActive,
  onInspectChange,
  onOpenNote,
  onDiscovered,
  onSavePose,
  onPointerLockChange,
  initialPose,
}: UniverseSceneProps) {
  const profile = QUALITY_PROFILES[quality];
  const textures = useMemo(() => createSubterraTextures(), []);
  const audioRef = useRef<SubterraAudio | null>(null);
  const coreCrystalRef = useRef<THREE.Mesh>(null);
  const motesRef = useRef<THREE.Points>(null);

  // Lifecycle for independent Subterra audio
  useEffect(() => {
    const audio = new SubterraAudio();
    audioRef.current = audio;
    if (audioEnabled) audio.start();
    audio.setMuted(muted);
    return () => {
      audio.dispose();
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (audioEnabled) audioRef.current?.start();
  }, [audioEnabled]);

  useEffect(() => {
    audioRef.current?.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    return () => textures.dispose();
  }, [textures]);

  // Circle colliders for cylindrical/organic structures
  const colliders = useMemo<ColliderCircle[]>(
    () => [
      { x: 0, z: -28, radius: 6.2, label: 'central-spire' },
      { x: 15.5, z: 4.5, radius: 2.6, label: 'hydroponic-planter' },
      { x: -4.4, z: 13.5, radius: 0.75, label: 'waypoint-kiosk' },
      { x: 0, z: PAVILION_CENTER_Z - 1.2, radius: 1.0, label: 'archive-pedestal' },
    ],
    []
  );

  // Exact AABB box colliders for rectangular megablocks and enterable Archive Pavilion walls
  const boxColliders = useMemo<ColliderBox[]>(() => {
    const wallHalfT = 0.35;
    const doorwayHalfW = 2.0; // Leaves a clean 4.0m south entrance open
    return [
      // Flanking megablock towers
      { minX: -29, maxX: -19, minZ: -15, maxZ: -5, label: 'tower-west-1' },
      { minX: 19, maxX: 29, minZ: -19, maxZ: -9, label: 'tower-east-1' },
      { minX: -26.5, maxX: -17.5, minZ: -32.5, maxZ: -23.5, label: 'tower-west-2' },
      { minX: 17.5, maxX: 26.5, minZ: -36.5, maxZ: -27.5, label: 'tower-east-2' },
      // Archive Pavilion walls (west, east, north, and split south doorway walls)
      {
        minX: -PAVILION_HALF_W - wallHalfT,
        maxX: -PAVILION_HALF_W + wallHalfT,
        minZ: PAVILION_CENTER_Z - PAVILION_HALF_D - wallHalfT,
        maxZ: PAVILION_CENTER_Z + PAVILION_HALF_D + wallHalfT,
        label: 'pavilion-west-wall',
      },
      {
        minX: PAVILION_HALF_W - wallHalfT,
        maxX: PAVILION_HALF_W + wallHalfT,
        minZ: PAVILION_CENTER_Z - PAVILION_HALF_D - wallHalfT,
        maxZ: PAVILION_CENTER_Z + PAVILION_HALF_D + wallHalfT,
        label: 'pavilion-east-wall',
      },
      {
        minX: -PAVILION_HALF_W - wallHalfT,
        maxX: PAVILION_HALF_W + wallHalfT,
        minZ: PAVILION_CENTER_Z - PAVILION_HALF_D - wallHalfT,
        maxZ: PAVILION_CENTER_Z - PAVILION_HALF_D + wallHalfT,
        label: 'pavilion-north-wall',
      },
      {
        minX: -PAVILION_HALF_W - wallHalfT,
        maxX: -doorwayHalfW,
        minZ: PAVILION_CENTER_Z + PAVILION_HALF_D - wallHalfT,
        maxZ: PAVILION_CENTER_Z + PAVILION_HALF_D + wallHalfT,
        label: 'pavilion-south-left-wall',
      },
      {
        minX: doorwayHalfW,
        maxX: PAVILION_HALF_W + wallHalfT,
        minZ: PAVILION_CENTER_Z + PAVILION_HALF_D - wallHalfT,
        maxZ: PAVILION_CENTER_Z + PAVILION_HALF_D + wallHalfT,
        label: 'pavilion-south-right-wall',
      },
    ];
  }, []);

  // Floating luminous geothermal dust motes
  const moteGeo = useMemo(() => {
    const count = Math.floor(profile.rainCount * 0.45);
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const rand = mulberry32(2088);
    const c = new THREE.Color();
    const moteColors = ['#00e5d4', '#ff9b42', '#ff5b84', '#6ee7b7'];

    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const r = rand() * 38;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 0.6 + rand() * 24;
      pos[i * 3 + 2] = Math.sin(a) * r - 8;
      c.set(moteColors[Math.floor(rand() * moteColors.length)]);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return geo;
  }, [profile.rainCount]);

  useEffect(() => {
    return () => moteGeo.dispose();
  }, [moteGeo]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    if (coreCrystalRef.current) {
      coreCrystalRef.current.rotation.y += dt * 0.85;
      coreCrystalRef.current.rotation.x = Math.sin(t * 0.7) * 0.18;
      coreCrystalRef.current.position.y = 2.05 + Math.sin(t * 1.4) * 0.12;
    }

    if (motesRef.current) {
      const attr = motesRef.current.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) + dt * 0.42;
        if (y > 25) y = 0.6;
        attr.setY(i, y);
      }
      attr.needsUpdate = true;
    }
  });

  const spawn = useMemo(
    () =>
      initialPose ?? {
        position: [0, 1.72, 22] as [number, number, number],
        yaw: 0,
        pitch: 0.06,
      },
    [initialPose]
  );

  const handleStep = useCallback(() => {
    audioRef.current?.playTileStep();
  }, []);

  const handleInteract = useCallback(
    (item: InteractableItem) => {
      audioRef.current?.triggerChime();
      onDiscovered(item.id);
      onOpenNote(item);
    },
    [onDiscovered, onOpenNote]
  );

  return (
    <>
      <color attach="background" args={['#09111f']} />

      {/* Rich multi-hue artificial lighting rig */}
      <hemisphereLight args={['#1d3d66', '#2b1920', 0.9]} />
      <ambientLight color="#182a45" intensity={0.45} />
      <directionalLight
        position={[22, 34, 24]}
        color="#ffd5a6"
        intensity={1.15}
        castShadow
        shadow-mapSize={[profile.shadowMapSize, profile.shadowMapSize]}
        shadow-camera-left={-44}
        shadow-camera-right={44}
        shadow-camera-top={44}
        shadow-camera-bottom={-44}
        shadow-camera-near={5}
        shadow-camera-far={125}
        shadow-bias={-0.0005}
        shadow-normalBias={0.04}
      />
      <directionalLight position={[-28, 20, -24]} color="#38d9d6" intensity={0.8} />

      {/* Per-world baked-once IBL matching Subterra Spire's subterranean neon palette (zero runtime capture) */}
      <Environment resolution={256} frames={1} environmentIntensity={0.62}>
        {/* Overhead cyan tectonic fissure strip */}
        <Lightformer
          form="rect"
          intensity={2.2}
          color="#00e5d4"
          position={[0, 12, -2]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[26, 6, 1]}
        />
        {/* Warm amber geothermal key bounce */}
        <Lightformer
          form="ring"
          intensity={1.8}
          color="#ff9b42"
          position={[14, 5, 10]}
          rotation={[0, -Math.PI / 4, 0]}
          scale={10}
        />
        {/* Cool cobalt cavern zenith fill */}
        <Lightformer
          form="rect"
          intensity={1.1}
          color="#2c5fa8"
          position={[-14, 8, -10]}
          rotation={[Math.PI / 3, Math.PI / 4, 0]}
          scale={[22, 12, 1]}
        />
        {/* Subtle coral/emerald lower accent bounce */}
        <Lightformer
          form="rect"
          intensity={0.9}
          color="#ff4f79"
          position={[-16, 1, 6]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[12, 4, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.8}
          color="#2ee68a"
          position={[16, 1, 4]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[10, 4, 1]}
        />
      </Environment>

      {/* Enclosed vaulted subterranean cavern dome */}
      <mesh position={[0, -2, -6]}>
        <sphereGeometry args={[56, 32, 20]} />
        <meshStandardMaterial color="#101826" roughness={0.92} side={THREE.BackSide} />
      </mesh>

      {/* Glowing overhead tectonic fissure strips */}
      {[-18, 0, 18].map((rx, i) => (
        <mesh key={rx} position={[rx, 38 - i * 1.5, -14]} rotation={[Math.PI / 2, 0, 0.25]}>
          <torusGeometry args={[12 + i * 3, 0.16, 6, 48, Math.PI * 0.85]} />
          <meshBasicMaterial color={i === 1 ? '#00e5d4' : '#ff9b42'} />
        </mesh>
      ))}

      {/* Polished slate civic plaza floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, 0, -4]}>
        <circleGeometry args={[50, 48]} />
        <meshStandardMaterial
          map={textures.plazaMap}
          emissiveMap={textures.plazaEmissive}
          emissive="#1ad8d0"
          emissiveIntensity={0.45}
          roughness={0.34}
          metalness={0.35}
        />
      </mesh>

      {/* Central glowing transit promenade leading straight into the Archive Pavilion */}
      <mesh position={[0, 0.015, 11]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.4, 22]} />
        <meshStandardMaterial color="#112638" emissive="#00c4bc" emissiveIntensity={0.35} roughness={0.28} />
      </mesh>

      {/* === CENTRAL GEOTHERMAL SPIRE === */}
      <group position={[0, 0, -28]}>
        <mesh position={[0, 21, 0]} castShadow>
          <cylinderGeometry args={[2.1, 6.2, 42, 8]} />
          <meshStandardMaterial color="#1b2638" roughness={0.55} metalness={0.45} />
        </mesh>
        {[6, 13, 20, 27, 34].map((ry, i) => (
          <mesh key={ry} position={[0, ry, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[5.8 - i * 0.72, 0.28, 8, 32]} />
            <meshBasicMaterial color={i % 2 === 0 ? '#00e5d4' : '#ff9b42'} />
          </mesh>
        ))}
        <pointLight position={[0, 12, 8]} color="#ff9b42" intensity={60} distance={48} decay={2} />
      </group>

      {/* === FLANKING MEGABLOCK TOWERS === */}
      {[
        [-24, 20, -10, 10, 40, 10],
        [24, 22, -14, 10, 44, 10],
        [-22, 18, -28, 9, 36, 9],
        [22, 19, -32, 9, 38, 9],
      ].map(([tx, ty, tz, w, h, d], i) => (
        <mesh key={i} position={[tx, ty, tz]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial
            map={textures.towerFacadeMap}
            emissiveMap={textures.towerEmissiveMap}
            emissive="#ffffff"
            emissiveIntensity={0.85}
            roughness={0.62}
            metalness={0.28}
          />
        </mesh>
      ))}

      {/* === ENTERABLE TRANSIT ARCHIVE PAVILION === */}
      <group position={[0, 0, PAVILION_CENTER_Z]}>
        {/* Interior illuminated floor pad */}
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[PAVILION_HALF_W * 2, PAVILION_HALF_D * 2]} />
          <meshStandardMaterial color="#18273c" emissive="#0e4f54" emissiveIntensity={0.4} roughness={0.25} />
        </mesh>

        {/* Left & Right walls */}
        <mesh position={[-PAVILION_HALF_W, 3.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.7, 6.2, PAVILION_HALF_D * 2]} />
          <meshStandardMaterial map={textures.pavilionWallMap} roughness={0.58} metalness={0.2} />
        </mesh>
        <mesh position={[PAVILION_HALF_W, 3.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.7, 6.2, PAVILION_HALF_D * 2]} />
          <meshStandardMaterial map={textures.pavilionWallMap} roughness={0.58} metalness={0.2} />
        </mesh>

        {/* Back (north) wall */}
        <mesh position={[0, 3.1, -PAVILION_HALF_D]} castShadow receiveShadow>
          <boxGeometry args={[PAVILION_HALF_W * 2 + 0.7, 6.2, 0.7]} />
          <meshStandardMaterial map={textures.pavilionWallMap} roughness={0.58} metalness={0.2} />
        </mesh>

        {/* Front (south) wall left & right of open doorway */}
        <mesh position={[-4.05, 3.1, PAVILION_HALF_D]} castShadow receiveShadow>
          <boxGeometry args={[4.1, 6.2, 0.7]} />
          <meshStandardMaterial map={textures.pavilionWallMap} roughness={0.58} metalness={0.2} />
        </mesh>
        <mesh position={[4.05, 3.1, PAVILION_HALF_D]} castShadow receiveShadow>
          <boxGeometry args={[4.1, 6.2, 0.7]} />
          <meshStandardMaterial map={textures.pavilionWallMap} roughness={0.58} metalness={0.2} />
        </mesh>

        {/* Overhead lintel framing open doorway */}
        <mesh position={[0, 5.1, PAVILION_HALF_D]} castShadow>
          <boxGeometry args={[4.2, 2.2, 0.75]} />
          <meshStandardMaterial color="#1f2d40" roughness={0.55} />
        </mesh>

        {/* Glowing cyan + amber doorway arch strips */}
        <mesh position={[-2.05, 2.0, PAVILION_HALF_D + 0.4]}>
          <boxGeometry args={[0.14, 4.0, 0.14]} />
          <meshBasicMaterial color="#00e5d4" />
        </mesh>
        <mesh position={[2.05, 2.0, PAVILION_HALF_D + 0.4]}>
          <boxGeometry args={[0.14, 4.0, 0.14]} />
          <meshBasicMaterial color="#00e5d4" />
        </mesh>
        <mesh position={[0, 4.0, PAVILION_HALF_D + 0.4]}>
          <boxGeometry args={[4.25, 0.16, 0.16]} />
          <meshBasicMaterial color="#ff9b42" />
        </mesh>

        {/* Roof slab & recessed interior ceiling strip lights */}
        <mesh position={[0, 6.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[PAVILION_HALF_W * 2 + 1.4, 0.55, PAVILION_HALF_D * 2 + 1.4]} />
          <meshStandardMaterial color="#182233" roughness={0.62} metalness={0.35} />
        </mesh>
        {[-3, 3].map((lx) => (
          <mesh key={lx} position={[lx, 6.08, 0]}>
            <boxGeometry args={[0.28, 0.08, 7.6]} />
            <meshBasicMaterial color="#a8fff7" />
          </mesh>
        ))}

        {/* Interior Archive Data Core pedestal & rotating crystal hologram */}
        <group position={[0, 0, -1.2]}>
          <mesh position={[0, 0.6, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.75, 1.0, 1.2, 8]} />
            <meshStandardMaterial color="#1e2c40" roughness={0.4} metalness={0.65} />
          </mesh>
          <mesh ref={coreCrystalRef} position={[0, 2.05, 0]}>
            <octahedronGeometry args={[0.58, 0]} />
            <meshStandardMaterial
              color="#00f2de"
              emissive="#00d8c8"
              emissiveIntensity={1.6}
              roughness={0.12}
              metalness={0.3}
            />
          </mesh>
          <pointLight position={[0, 2.3, 0]} color="#00f2de" intensity={32} distance={18} decay={2} />
        </group>
      </group>

      {/* === INTERACTIVE WAYPOINT KIOSK (EXTERIOR) === */}
      <group position={[-4.4, 0, 13.5]} rotation={[0, 0.45, 0]}>
        <mesh position={[0, 1.15, 0]} castShadow>
          <boxGeometry args={[1.1, 2.3, 0.32]} />
          <meshStandardMaterial color="#1c2738" roughness={0.45} metalness={0.6} />
        </mesh>
        <mesh position={[0, 1.38, 0.17]}>
          <planeGeometry args={[0.84, 1.15]} />
          <meshBasicMaterial color="#ff9b42" />
        </mesh>
        <pointLight position={[0, 1.4, 0.6]} color="#ff9b42" intensity={10} distance={8} decay={2} />
      </group>

      {/* === HYDROPONIC TERRACE & INTERACTIVE TERMINAL (EAST) === */}
      <group position={[15.5, 0, 4.5]}>
        <mesh position={[0, 0.4, 0]} receiveShadow castShadow>
          <cylinderGeometry args={[2.5, 2.7, 0.8, 12]} />
          <meshStandardMaterial color="#1e2a3a" roughness={0.6} />
        </mesh>
        {[
          [-1.0, 0],
          [1.0, 0],
          [0, -1.0],
          [0, 1.0],
        ].map(([gx, gz], i) => (
          <mesh key={i} position={[gx, 2.6, gz]}>
            <cylinderGeometry args={[0.28, 0.28, 3.8, 12]} />
            <meshStandardMaterial
              color="#2ee68a"
              emissive="#19d478"
              emissiveIntensity={1.1}
              roughness={0.22}
            />
          </mesh>
        ))}
        <pointLight position={[0, 3.0, 0]} color="#2ee68a" intensity={26} distance={18} decay={2} />
      </group>
      <group position={[12.4, 0, 4.2]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 1.0, 0]} castShadow>
          <boxGeometry args={[0.75, 2.0, 0.35]} />
          <meshStandardMaterial color="#1c2738" roughness={0.45} metalness={0.6} />
        </mesh>
        <mesh position={[0, 1.32, 0.19]}>
          <planeGeometry args={[0.56, 0.68]} />
          <meshBasicMaterial color="#2ee68a" />
        </mesh>
      </group>

      {/* Slowly rising luminous dust motes */}
      <points ref={motesRef} geometry={moteGeo}>
        <pointsMaterial
          size={0.18}
          vertexColors
          transparent
          opacity={0.72}
          depthWrite={false}
        />
      </points>

      {/* Reuse existing FirstPersonController from src/engine/ */}
      <FirstPersonController
        spawn={spawn}
        getHeight={getFlatFloor}
        isWalkable={isInsideCavern}
        colliders={colliders}
        boxColliders={boxColliders}
        interactables={INTERACTABLES}
        paused={paused}
        introLockActive={introLockActive}
        onStep={handleStep}
        onInspectChange={onInspectChange}
        onInteract={handleInteract}
        onSavePose={onSavePose}
        onPointerLockChange={onPointerLockChange}
      />
    </>
  );
}
