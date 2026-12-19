/**
 * World-agnostic technical contracts used by engine systems and adapters.
 * Zero creative assumptions about palette, fog, genre, or perspective.
 */

export type EngineQualityTier = 'low' | 'medium' | 'high';

export interface SpatialPoint3 {
  x: number;
  y: number;
  z: number;
}

export interface CircleColliderXZ {
  x: number;
  z: number;
  radius: number;
  tag?: string;
}

export interface BoxColliderXZ {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  tag?: string;
}

export interface HeightSampler {
  getHeight: (x: number, z: number) => number;
  isWalkable?: (x: number, z: number) => boolean;
}

export interface InteractableDescriptor {
  id: string;
  position: [number, number, number];
  radius: number;
  label: string;
  payload?: Record<string, unknown>;
}

export interface WorldLifecycleState {
  worldId: string;
  elapsedSeconds: number;
  discoveredIds: string[];
  customState?: Record<string, unknown>;
}

export interface WorldAssetManifest {
  worldId: string;
  usesProceduralTextures?: boolean;
  usesCustomShaders?: boolean;
  usesAudio?: boolean;
  externalAssetUrls?: string[];
}
