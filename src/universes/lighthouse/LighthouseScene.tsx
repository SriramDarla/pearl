import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EffectComposer } from '@react-three/postprocessing';
import { AudioEngine } from '../../engine/audio/AudioEngine';
import { MonochromeFilmEffect } from '../../engine/effects/MonochromeFilmEffect';
import { FirstPersonController } from '../../engine/player/FirstPersonController';
import {
  QUALITY_PROFILES,
  type ColliderCircle,
  type InteractableItem,
  type UniverseSceneProps,
} from '../../engine/types';
import { CoastalDetails } from './components/CoastalDetails';
import { Interactables, buildLighthouseInteractables } from './components/Interactables';
import { LighthouseTower } from './components/LighthouseTower';
import { Terrain } from './components/Terrain';
import { TurbulentOcean } from './components/TurbulentOcean';
import { WeatherSystem } from './components/WeatherSystem';
import {
  COTTAGE_POS,
  LIGHTHOUSE_POS,
  getIslandHeight,
  getShoreProximity,
  isWalkablePoint,
  isWetRock,
} from './heightmap';
import { LIGHTHOUSE_AUDIO_CONFIG } from './lighthouseAudio';
import { createLighthouseTextures } from './textures';

const FOG_COLOR = '#a4a4a4';
const FOG_DENSITY = 0.0112;

export function LighthouseScene({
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
  const textures = useMemo(() => createLighthouseTextures(), []);
  const interactables = useMemo(() => buildLighthouseInteractables(), []);

  // Architectural static colliders merged with instanced boulder colliders
  const baseColliders = useMemo<ColliderCircle[]>(
    () => [
      { x: LIGHTHOUSE_POS[0], z: LIGHTHOUSE_POS[1], radius: 5.55, label: 'lighthouse' },
      { x: COTTAGE_POS[0], z: COTTAGE_POS[1], radius: 5.2, label: 'cottage' },
    ],
    []
  );
  const [boulderColliders, setBoulderColliders] = useState<ColliderCircle[]>([]);
  const allColliders = useMemo(
    () => [...baseColliders, ...boulderColliders],
    [baseColliders, boulderColliders]
  );

  // Audio engine lifecycle
  const audioRef = useRef<AudioEngine | null>(null);
  useEffect(() => {
    const engine = new AudioEngine(LIGHTHOUSE_AUDIO_CONFIG);
    audioRef.current = engine;
    if (audioEnabled) {
      engine.start();
    }
    engine.setMuted(muted);
    return () => {
      engine.dispose();
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (audioEnabled && audioRef.current) {
      audioRef.current.start();
    }
  }, [audioEnabled]);

  useEffect(() => {
    audioRef.current?.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    return () => {
      textures.dispose();
    };
  }, [textures]);

  const spawn = useMemo(() => {
    if (initialPose) return initialPose;
    const y = getIslandHeight(2.5, 14) + 1.72;
    // Slight inward yaw to frame lighthouse prominently right-of-center with sea & cottage flanking
    return {
      position: [2.5, y, 14] as [number, number, number],
      yaw: 0.04,
      pitch: 0.095,
    };
  }, [initialPose]);

  const handleStep = useCallback((x: number, z: number) => {
    audioRef.current?.playFootstep(isWetRock(x, z));
  }, []);

  const handlePositionUpdate = useCallback((x: number, y: number, z: number) => {
    const shore = getShoreProximity(x, z);
    const elev = Math.max(0, Math.min(1, (y - 2) / 10));
    audioRef.current?.updateMix(shore, elev);
  }, []);

  const handleLightning = useCallback(() => {
    window.setTimeout(() => {
      audioRef.current?.triggerThunder(0.55);
    }, 1100 + Math.random() * 1400);
  }, []);

  const handleInteract = useCallback(
    (item: InteractableItem) => {
      onDiscovered(item.id);
      onOpenNote(item);
    },
    [onDiscovered, onOpenNote]
  );

  const handleCollidersReady = useCallback((cols: ColliderCircle[]) => {
    setBoulderColliders(cols);
  }, []);

  return (
    <>
      <color attach="background" args={[FOG_COLOR]} />
      <fogExp2 attach="fog" args={[FOG_COLOR, FOG_DENSITY]} />

      {/* Strictly neutral monochrome overcast lighting rig */}
      <hemisphereLight args={['#c8c8c8', '#222222', 0.85]} />
      <ambientLight color="#909090" intensity={0.28} />
      <directionalLight
        position={[-38, 52, -62]}
        color="#f0f0f0"
        intensity={1.95}
        castShadow
        shadow-mapSize={[profile.shadowMapSize, profile.shadowMapSize]}
        shadow-camera-left={-65}
        shadow-camera-right={65}
        shadow-camera-top={65}
        shadow-camera-bottom={-65}
        shadow-camera-near={5}
        shadow-camera-far={220}
        shadow-bias={-0.0005}
      />
      {/* Subtle silver rim fill from opposite horizon to preserve cliff silhouette */}
      <directionalLight position={[42, 18, 48]} color="#9e9e9e" intensity={0.42} />

      <WeatherSystem
        rainCount={profile.rainCount}
        baseFogDensity={FOG_DENSITY}
        onLightning={handleLightning}
      />

      <Terrain segments={profile.terrainSegments} textures={textures} />

      <CoastalDetails
        boulderCount={profile.boulderCount}
        stoneCount={profile.stoneCount}
        grassCount={profile.grassCount}
        textures={textures}
        onCollidersReady={handleCollidersReady}
      />

      <LighthouseTower textures={textures} />

      <TurbulentOcean
        segments={profile.oceanSegments}
        fogColor={FOG_COLOR}
        fogDensity={FOG_DENSITY}
      />

      <Interactables items={interactables} textures={textures} />

      <FirstPersonController
        spawn={spawn}
        getHeight={getIslandHeight}
        isWalkable={isWalkablePoint}
        colliders={allColliders}
        interactables={interactables}
        paused={paused}
        introLockActive={introLockActive}
        onStep={handleStep}
        onPositionUpdate={handlePositionUpdate}
        onInspectChange={onInspectChange}
        onInteract={handleInteract}
        onSavePose={onSavePose}
        onPointerLockChange={onPointerLockChange}
      />

      <EffectComposer multisampling={0}>
        <MonochromeFilmEffect
          grain={0.052}
          vignette={0.34}
          flicker={0.02}
          distortion={0.035}
          scratch={0.065}
        />
      </EffectComposer>
    </>
  );
}
