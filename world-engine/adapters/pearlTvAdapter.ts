/**
 * Optional adapter connecting any World Engine package to Pearl's CRT TV registry.
 * Keeps world-engine/ decoupled from src/tv/ and src/engine/registry.ts.
 */
import type { WorldCreativeSpec } from '../core/worldSpec';

export interface PearlBroadcastStub {
  id: string;
  code: string;
  timestamp: string;
  category: 'TRANSMISSION' | 'WEATHER' | 'BULLETIN' | 'ANOMALY' | 'TEST';
  headline: string;
  body: string;
}

export function createBroadcastPlaceholder(spec: WorldCreativeSpec): PearlBroadcastStub {
  return {
    id: `${spec.identity.id}-b01`,
    code: 'TX-001',
    timestamp: '00:00',
    category: 'TEST',
    headline: `${spec.identity.name.toUpperCase()} — CARRIER READY`,
    body: spec.identity.concept || 'Awaiting world-specific broadcast transmissions.',
  };
}
