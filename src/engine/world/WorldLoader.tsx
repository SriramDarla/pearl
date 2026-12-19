import { Component, Suspense, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import {
  QUALITY_PROFILES,
  type InteractableItem,
  type QualityLevel,
  type SpawnPose,
  type UniverseDefinition,
} from '../types';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class CanvasErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            width: '100vw',
            height: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: '#0b0b0b',
            color: '#c8c8c8',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            letterSpacing: '0.08em',
            padding: '2rem',
            textAlign: 'center',
          }}
        >
          <p style={{ fontSize: '0.85rem', opacity: 0.7 }}>SIGNAL DEGRADED — RENDER FAULT</p>
          <p style={{ fontSize: '0.8rem', marginTop: '0.75rem', maxWidth: '520px', opacity: 0.85 }}>
            {this.state.message}
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

interface WorldLoaderProps {
  universe: UniverseDefinition;
  quality: QualityLevel;
  audioEnabled: boolean;
  muted: boolean;
  paused: boolean;
  introLockActive: boolean;
  initialPose?: SpawnPose;
  onInspectChange: (item: InteractableItem | null) => void;
  onOpenNote: (item: InteractableItem) => void;
  onDiscovered: (id: string) => void;
  onSavePose: (pose: SpawnPose) => void;
  onPointerLockChange: (locked: boolean) => void;
}

export function WorldLoader({
  universe,
  quality,
  audioEnabled,
  muted,
  paused,
  introLockActive,
  initialPose,
  onInspectChange,
  onOpenNote,
  onDiscovered,
  onSavePose,
  onPointerLockChange,
}: WorldLoaderProps) {
  const profile = QUALITY_PROFILES[quality];
  const Scene = universe.SceneComponent;

  return (
    <CanvasErrorBoundary>
      <div
        style={{
          position: 'fixed',
          inset: 0,
          width: '100%',
          height: '100%',
          overflow: 'hidden',
          background: '#0b0b0b',
        }}
      >
        <Canvas
          style={{ width: '100%', height: '100%', display: 'block' }}
          shadows="percentage"
          dpr={profile.dpr}
          camera={{ fov: 50, near: 0.15, far: 420, position: universe.spawn.position }}
          gl={{
            antialias: true,
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
            powerPreference: 'high-performance',
          }}
        >
          <Suspense fallback={null}>
            <Scene
              quality={quality}
              audioEnabled={audioEnabled}
              muted={muted}
              paused={paused}
              introLockActive={introLockActive}
              initialPose={initialPose}
              onInspectChange={onInspectChange}
              onOpenNote={onOpenNote}
              onDiscovered={onDiscovered}
              onSavePose={onSavePose}
              onPointerLockChange={onPointerLockChange}
            />
          </Suspense>
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  );
}
