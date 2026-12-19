import { useCallback, useMemo, useRef } from 'react';
import type * as THREE from 'three';
import { Environment, Lightformer } from '@react-three/drei';
import {
  QUALITY_PROFILES,
  type InteractableItem,
  type UniverseSceneProps,
} from '../../engine/types';
import {
  CITY_INTERACTABLES,
  buildCityBoxColliders,
  buildCityCircleColliders,
  getCityCeilingAt,
  getCityGroundHeight,
  isCityWalkable,
} from './cityLayout';
import { ThirdPersonController } from './components/ThirdPersonController';
import { WhiteCityBuildings } from './components/WhiteCityBuildings';
import { WhiteCityWorld } from './components/WhiteCityWorld';

/**
 * Connected World 001 — The White City (v2).
 * A blank-canvas miniature town in the soft, chunky, rounded storybook style of
 * Messenger: round-headed chibi avatar, squat rounded houses with big roofs,
 * painterly baked ground-AO, gradient sky and cloud banks.
 * Everything is plain white and every building can be entered.
 */
export function WhiteCityScene({
  quality,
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
  const boxColliders = useMemo(() => buildCityBoxColliders(), []);
  const circleColliders = useMemo(() => buildCityCircleColliders(), []);
  const glowRef = useRef<THREE.PointLight>(null);

  // Capture initial spawn ONCE on mount so periodic onSavePose updates never reset the player
  const initialSpawnRef = useRef(
    initialPose ?? {
      position: [0, 0, 11] as [number, number, number],
      yaw: 0,
      pitch: 0.42,
    }
  );
  const spawn = initialSpawnRef.current;

  const handleInteract = useCallback(
    (item: InteractableItem) => {
      onDiscovered(item.id);
      onOpenNote(item);
    },
    [onDiscovered, onOpenNote]
  );

  return (
    <>
      <color attach="background" args={['#f1f5f9']} />
      <fog attach="fog" args={['#f1f5f9', 95, 280]} />

      {/* Soft, warm-sun / cool-sky rig: white surfaces stay readable, never flat */}
      <hemisphereLight args={['#f7fbff', '#d3d6db', 0.85]} />
      <ambientLight color="#e8ecf2" intensity={0.22} />
      <directionalLight
        position={[34, 52, 26]}
        color="#fff6e6"
        intensity={1.25}
        castShadow
        shadow-mapSize={[profile.shadowMapSize, profile.shadowMapSize]}
        shadow-camera-left={-54}
        shadow-camera-right={54}
        shadow-camera-top={54}
        shadow-camera-bottom={-54}
        shadow-camera-near={5}
        shadow-camera-far={160}
        shadow-bias={-0.0004}
        shadow-normalBias={0.04}
      />
      <directionalLight position={[-30, 22, -26]} color="#cfe0f2" intensity={0.4} />

      {/* Interior glow that follows the avatar indoors (constant light count) */}
      <pointLight ref={glowRef} color="#fff1d8" intensity={0} distance={12} decay={1.6} />

      {/* Baked-once soft sky bounce (zero per-frame cost) */}
      <Environment resolution={128} frames={1} environmentIntensity={0.4}>
        <Lightformer form="ring" intensity={1.4} color="#dce9f5" position={[0, 14, 0]} rotation={[Math.PI / 2, 0, 0]} scale={24} />
        <Lightformer form="rect" intensity={1.1} color="#fff6e6" position={[14, 8, 14]} rotation={[0, -Math.PI / 4, 0]} scale={[16, 10, 1]} />
        <Lightformer form="rect" intensity={0.75} color="#c8d0da" position={[-14, 4, -14]} rotation={[0, Math.PI / 4, 0]} scale={[20, 8, 1]} />
      </Environment>

      <WhiteCityWorld />
      <WhiteCityBuildings />

      <ThirdPersonController
        spawn={spawn}
        getHeight={getCityGroundHeight}
        getCeilingAt={getCityCeilingAt}
        glowRef={glowRef}
        isWalkable={isCityWalkable}
        circleColliders={circleColliders}
        boxColliders={boxColliders}
        interactables={CITY_INTERACTABLES}
        paused={paused}
        introLockActive={introLockActive}
        onInspectChange={onInspectChange}
        onInteract={handleInteract}
        onSavePose={onSavePose}
        onPointerLockChange={onPointerLockChange}
      />
    </>
  );
}
