import type { PearlPersistedRoot, QualityLevel, SpawnPose, UniversePersistedState } from './types';

const STORAGE_KEY = 'pearl:state:v1';

const DEFAULT_ROOT: PearlPersistedRoot = {
  lastChannelId: 'lighthouse',
  quality: 'medium',
  muted: false,
  universes: {},
};

export function loadPersistedState(): PearlPersistedRoot {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_ROOT);
    const parsed = JSON.parse(raw) as Partial<PearlPersistedRoot>;
    return {
      lastChannelId: parsed.lastChannelId ?? DEFAULT_ROOT.lastChannelId,
      quality: (['low', 'medium', 'high'].includes(parsed.quality ?? '')
        ? parsed.quality
        : 'medium') as QualityLevel,
      muted: Boolean(parsed.muted),
      universes: parsed.universes ?? {},
    };
  } catch {
    return structuredClone(DEFAULT_ROOT);
  }
}

export function savePersistedState(state: PearlPersistedRoot): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or privacy-mode failures.
  }
}

export function getUniverseState(
  root: PearlPersistedRoot,
  universeId: string
): UniversePersistedState {
  return (
    root.universes[universeId] ?? {
      discoveredIds: [],
      totalSeconds: 0,
      lastVisitedAt: Date.now(),
    }
  );
}

export function updateUniversePose(
  root: PearlPersistedRoot,
  universeId: string,
  pose: SpawnPose
): PearlPersistedRoot {
  const prev = getUniverseState(root, universeId);
  const next: PearlPersistedRoot = {
    ...root,
    universes: {
      ...root.universes,
      [universeId]: {
        ...prev,
        lastPose: pose,
        lastVisitedAt: Date.now(),
      },
    },
  };
  savePersistedState(next);
  return next;
}

export function markUniverseDiscovered(
  root: PearlPersistedRoot,
  universeId: string,
  itemId: string
): PearlPersistedRoot {
  const prev = getUniverseState(root, universeId);
  if (prev.discoveredIds.includes(itemId)) return root;
  const next: PearlPersistedRoot = {
    ...root,
    universes: {
      ...root.universes,
      [universeId]: {
        ...prev,
        discoveredIds: [...prev.discoveredIds, itemId],
        lastVisitedAt: Date.now(),
      },
    },
  };
  savePersistedState(next);
  return next;
}
