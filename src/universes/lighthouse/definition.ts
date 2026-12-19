import { lazy } from 'react';
import type { UniverseDefinition } from '../../engine/types';
import { getIslandHeight } from './heightmap';

const LighthouseScene = lazy(() =>
  import('./LighthouseScene').then((m) => ({ default: m.LighthouseScene }))
);

export const LIGHTHOUSE_UNIVERSE: UniverseDefinition = {
  id: 'lighthouse',
  channel: '01',
  title: 'THE LIGHTHOUSE',
  subtitle: 'North Atlantic Station · Uncharted Headland',
  frequency: '114.25 MHz',
  status: 'SIGNAL LOCKED',
  yearHint: 'CIRCA 1912',
  monochrome: true,
  previewSummary:
    'A strict monochrome maritime station caught inside a persistent storm front. The beam turns at regular intervals, though no keeper answers the bell.',
  broadcasts: [
    {
      id: 'b-01',
      code: 'TX-014',
      timestamp: '03:17 GMT',
      category: 'WEATHER',
      headline: 'GALE WARNING — OUTER SHOALS',
      body: 'Barometric pressure falling sharply across Sector IV. Visibility reduced to forty fathoms in heavy salt mist. All vessels hold clear of the basalt spine.',
    },
    {
      id: 'b-02',
      code: 'TX-019',
      timestamp: '03:42 GMT',
      category: 'TRANSMISSION',
      headline: 'AUTOMATED STATION KEEPING',
      body: 'Light optic operating on secondary oil reserve. Foghorn sounded every twenty seconds. Do not rely on mainland time signals until morning.',
    },
    {
      id: 'b-03',
      code: 'TX-022',
      timestamp: '04:01 GMT',
      category: 'ANOMALY',
      headline: 'CROSS-BAND INTERFERENCE DETECTED',
      body: 'Brief voice carrier bled from Channel 02 during the last sweep. Content unintelligible — only a steady metallic tapping matching the bell cadence.',
    },
  ],
  spawn: {
    position: [2.5, getIslandHeight(2.5, 14) + 1.72, 14],
    yaw: 0.04,
    pitch: 0.095,
  },
  SceneComponent: LighthouseScene,
};
