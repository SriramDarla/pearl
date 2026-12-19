/**
 * Minimal namespaced localStorage helper for arbitrary worlds.
 * No background timers, no network calls, safe in private-browsing contexts.
 */
export function readWorldStorage<T>(namespace: string, worldId: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(`${namespace}:${worldId}`);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeWorldStorage<T>(namespace: string, worldId: string, value: T): void {
  try {
    window.localStorage.setItem(`${namespace}:${worldId}`, JSON.stringify(value));
  } catch {
    // Ignore storage quota or restricted context errors.
  }
}
