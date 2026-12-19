import type { ComponentType } from 'react';

export type QualityLevel = 'low' | 'medium' | 'high';

export interface QualityProfile {
  oceanSegments: number;
  terrainSegments: number;
  boulderCount: number;
  stoneCount: number;
  grassCount: number;
  rainCount: number;
  shadowMapSize: number;
  dpr: [number, number];
}

export const QUALITY_PROFILES: Record<QualityLevel, QualityProfile> = {
  low: {
    oceanSegments: 96,
    terrainSegments: 96,
    boulderCount: 55,
    stoneCount: 220,
    grassCount: 380,
    rainCount: 450,
    shadowMapSize: 1024,
    dpr: [1, 1.25],
  },
  medium: {
    oceanSegments: 144,
    terrainSegments: 140,
    boulderCount: 95,
    stoneCount: 380,
    grassCount: 720,
    rainCount: 850,
    shadowMapSize: 2048,
    dpr: [1, 1.5],
  },
  high: {
    oceanSegments: 192,
    terrainSegments: 180,
    boulderCount: 135,
    stoneCount: 560,
    grassCount: 1100,
    rainCount: 1300,
    shadowMapSize: 2048,
    dpr: [1, 2],
  },
};

export interface BroadcastEntry {
  id: string;
  code: string;
  timestamp: string;
  category: 'TRANSMISSION' | 'WEATHER' | 'BULLETIN' | 'ANOMALY' | 'TEST';
  headline: string;
  body: string;
}

export interface ColliderCircle {
  x: number;
  z: number;
  radius: number;
  label?: string;
}

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  label?: string;
}

export interface InteractableItem {
  id: string;
  position: [number, number, number];
  radius: number;
  label: string;
  noteTitle: string;
  noteBody: string;
}

export interface SpawnPose {
  position: [number, number, number];
  yaw: number;
  pitch: number;
}

export interface UniverseSceneProps {
  quality: QualityLevel;
  audioEnabled: boolean;
  muted: boolean;
  paused: boolean;
  introLockActive: boolean;
  onInspectChange: (item: InteractableItem | null) => void;
  onOpenNote: (item: InteractableItem) => void;
  onDiscovered: (id: string) => void;
  onSavePose: (pose: SpawnPose) => void;
  onPointerLockChange: (locked: boolean) => void;
  initialPose?: SpawnPose;
}

export interface UniverseDefinition {
  id: string;
  channel: string;
  title: string;
  subtitle: string;
  frequency: string;
  status: 'SIGNAL LOCKED' | 'INTERMITTENT' | 'CARRIER LOST';
  yearHint: string;
  monochrome: boolean;
  previewSummary: string;
  previewRenderer?: (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => void;
  broadcasts: BroadcastEntry[];
  spawn: SpawnPose;
  SceneComponent: ComponentType<UniverseSceneProps>;
}

export interface UniversePersistedState {
  lastPose?: SpawnPose;
  discoveredIds: string[];
  totalSeconds: number;
  lastVisitedAt: number;
}

export interface PearlPersistedRoot {
  lastChannelId: string;
  quality: QualityLevel;
  muted: boolean;
  universes: Record<string, UniversePersistedState>;
}
