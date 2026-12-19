import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { InteractableItem } from '../../../engine/types';
import { getIslandHeight } from '../heightmap';
import type { MonochromeTextureSet } from '../textures';

export function buildLighthouseInteractables(): InteractableItem[] {
  const lanternY = getIslandHeight(4.2, 2.5);
  const crateY = getIslandHeight(-4.2, -59.5);
  const bellY = getIslandHeight(6.2, -55.5);

  return [
    {
      id: 'path-lantern',
      position: [4.2, lanternY + 1.3, 2.5],
      radius: 4.0,
      label: 'Inspect Mooring Lantern',
      noteTitle: 'IRON MOORING POST — SOUTH LANDING',
      noteBody:
        'A storm lantern hangs by rusted wire, still warm to the touch. Scratched into the tarred timber beneath it: "CH. 01 — WAIT FOR THE SECOND HORN. DO NOT TRUST THE SHIPPING FORECAST."',
    },
    {
      id: 'keeper-crate',
      position: [-4.2, crateY + 0.9, -59.5],
      radius: 4.2,
      label: 'Read Weathered Manifest',
      noteTitle: 'OIL & SUPPLY LEDGER — UNDATED',
      noteBody:
        'Water-warped pages stamped with an unrecognizable maritime seal. Three weeks of lamp oil are crossed out in graphite. The last entry reads: "The sea rose without tide. Something broadcast our station call-sign from the mainland — forty years early."',
    },
    {
      id: 'fog-bell',
      position: [6.2, bellY + 1.35, -55.5],
      radius: 4.2,
      label: 'Examine Fog Bell',
      noteTitle: 'CAST-IRON FOG BELL',
      noteBody:
        'The clapper is tied back with knotted hemp rope. Cold condensation beads along the rim. When you press a palm to the iron, a faint low hum vibrates through your wrist in time with the distant lighthouse beam.',
    },
  ];
}

interface InteractablesProps {
  items: InteractableItem[];
  textures: MonochromeTextureSet;
}

export function Interactables({ items, textures }: InteractablesProps) {
  const lanternLightRef = useRef<THREE.PointLight>(null);

  const groundHeights = useMemo(
    () => items.map((it) => getIslandHeight(it.position[0], it.position[2])),
    [items]
  );

  useFrame((state) => {
    if (lanternLightRef.current) {
      const t = state.clock.elapsedTime;
      lanternLightRef.current.intensity = 5.5 + Math.sin(t * 7.2) * 0.9 + Math.sin(t * 17.5) * 0.35;
    }
  });

  return (
    <group name="lighthouse-interactables">
      {/* 1. Mooring Post & Storm Lantern */}
      <group position={[items[0].position[0], groundHeights[0] - 0.1, items[0].position[2]]}>
        <mesh position={[0, 1.05, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.14, 0.18, 2.2, 10]} />
          <meshStandardMaterial
            color="#2c2c2c"
            map={textures.woodMap}
            bumpMap={textures.woodBump}
            bumpScale={0.14}
            roughness={0.92}
          />
        </mesh>
        <mesh position={[-0.28, 1.85, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 0.72, 8]} />
          <meshStandardMaterial color="#1f1f1f" roughness={0.7} metalness={0.6} />
        </mesh>
        {/* Hanging lantern cage */}
        <mesh position={[-0.55, 1.56, 0]}>
          <cylinderGeometry args={[0.13, 0.15, 0.32, 8]} />
          <meshStandardMaterial
            color="#ededed"
            emissive="#efefef"
            emissiveIntensity={1.2}
            roughness={0.2}
          />
        </mesh>
        <mesh position={[-0.55, 1.78, 0]}>
          <coneGeometry args={[0.2, 0.16, 8]} />
          <meshStandardMaterial color="#1c1c1c" roughness={0.65} metalness={0.7} />
        </mesh>
        <pointLight
          ref={lanternLightRef}
          position={[-0.55, 1.55, 0]}
          color="#f0f0f0"
          intensity={5.5}
          distance={12}
          decay={2}
        />
      </group>

      {/* 2. Weathered Supply Crate & Ledger */}
      <group
        position={[items[1].position[0], groundHeights[1] - 0.05, items[1].position[2]]}
        rotation={[0, 0.42, 0]}
      >
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 0.9, 0.85]} />
          <meshStandardMaterial
            color="#3f3f3f"
            map={textures.woodMap}
            bumpMap={textures.woodBump}
            bumpScale={0.14}
            roughness={0.9}
          />
        </mesh>
        {/* Open ledger book resting on top */}
        <mesh position={[0.08, 0.93, 0.04]} rotation={[-0.04, 0.25, 0]}>
          <boxGeometry args={[0.42, 0.05, 0.32]} />
          <meshStandardMaterial color="#bcbcbc" roughness={0.95} />
        </mesh>
      </group>

      {/* 3. Cast-Iron Fog Bell Pedestal */}
      <group position={[items[2].position[0], groundHeights[2] - 0.08, items[2].position[2]]}>
        <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 1.3, 0.85]} />
          <meshStandardMaterial color="#424242" map={textures.rockMap} roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.62, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.42, 0.68, 16]} />
          <meshStandardMaterial color="#202020" roughness={0.55} metalness={0.78} />
        </mesh>
        <mesh position={[0, 2.02, 0]}>
          <sphereGeometry args={[0.12, 10, 10]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.5} metalness={0.8} />
        </mesh>
      </group>
    </group>
  );
}
