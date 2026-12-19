import type { UniverseDefinition } from './types';
import { LIGHTHOUSE_UNIVERSE } from '../universes/lighthouse/definition';
import { SUBTERRA_SPIRE_UNIVERSE } from '../universes/subterra-spire/definition';
import { WHITE_CITY_UNIVERSE } from '../universes/white-city/definition';

/**
 * Central Universe Manager / Channel Registry.
 * Adding a new universe to Pearl is a single import + array entry.
 */
export const UNIVERSES: UniverseDefinition[] = [
  LIGHTHOUSE_UNIVERSE,
  SUBTERRA_SPIRE_UNIVERSE,
  WHITE_CITY_UNIVERSE,
];

export function getUniverses(): UniverseDefinition[] {
  return UNIVERSES;
}

export function getUniverseById(id: string): UniverseDefinition {
  return UNIVERSES.find((u) => u.id === id) ?? UNIVERSES[0];
}
