import { lazy } from 'react';
import type { UniverseDefinition } from '../../engine/types';

const SubterraSpireScene = lazy(() =>
  import('./SubterraSpireScene').then((m) => ({ default: m.SubterraSpireScene }))
);

export const SUBTERRA_SPIRE_UNIVERSE: UniverseDefinition = {
  id: 'subterra-spire',
  channel: '02',
  title: 'SUBTERRA SPIRE',
  subtitle: 'Level -14 Civic Plaza · Geothermal Vault',
  frequency: '248.80 MHz',
  status: 'SIGNAL LOCKED',
  yearHint: 'CYCLE 2194',
  monochrome: false,
  previewSummary:
    'A luminous subterranean cavern city lit in electric cyan, warm amber, cobalt, and emerald. Walk the transit promenade into the open Archive Pavilion.',
  previewRenderer: (ctx, w, h, t) => {
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#07101f');
    bg.addColorStop(0.58, '#0f2036');
    bg.addColorStop(1, '#091423');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle glowing cavern ribs
    ctx.strokeStyle = 'rgba(0, 229, 212, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.95, w * 0.62, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Central geothermal spire silhouette + pulsing rings
    ctx.fillStyle = '#122238';
    ctx.beginPath();
    ctx.moveTo(w * 0.44, h * 0.72);
    ctx.lineTo(w * 0.48, h * 0.12);
    ctx.lineTo(w * 0.52, h * 0.12);
    ctx.lineTo(w * 0.56, h * 0.72);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 4; i++) {
      const y = h * (0.24 + i * 0.11);
      const pulse = 0.55 + Math.sin(t * 2.2 + i) * 0.35;
      ctx.strokeStyle = i % 2 === 0 ? `rgba(0,229,212,${pulse})` : `rgba(255,155,66,${pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(w * 0.44, y);
      ctx.lineTo(w * 0.56, y);
      ctx.stroke();
    }

    // Flanking tower silhouettes with warm/coral/cyan lights
    const towers = [
      { x: 0.12, w: 0.13, top: 0.28 },
      { x: 0.75, w: 0.14, top: 0.24 },
    ];
    for (const tw of towers) {
      ctx.fillStyle = '#0c1829';
      ctx.fillRect(w * tw.x, h * tw.top, w * tw.w, h * (0.76 - tw.top));
      for (let r = 0; r < 6; r++) {
        ctx.fillStyle = r % 3 === 0 ? '#ff9b42' : r % 3 === 1 ? '#00d8cc' : '#ff4f79';
        ctx.fillRect(w * (tw.x + 0.02), h * (tw.top + 0.05 + r * 0.065), w * (tw.w - 0.04), 4);
      }
    }

    // Perspective transit promenade leading to open glowing pavilion door
    ctx.fillStyle = 'rgba(0, 216, 204, 0.28)';
    ctx.beginPath();
    ctx.moveTo(w * 0.46, h * 0.68);
    ctx.lineTo(w * 0.54, h * 0.68);
    ctx.lineTo(w * 0.64, h);
    ctx.lineTo(w * 0.36, h);
    ctx.closePath();
    ctx.fill();

    // Glowing pavilion arch
    ctx.strokeStyle = '#ff9b42';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(w * 0.45, h * 0.56, w * 0.1, h * 0.14);
  },
  broadcasts: [
    {
      id: 'subterra-b01',
      code: 'CIV-14',
      timestamp: '19:40 CYCLE',
      category: 'BULLETIN',
      headline: 'GEOTHERMAL CORE AT 94.2% NOMINAL',
      body: 'Level -14 civic lighting shifted to evening spectrum. Hydroponic Terrace East reports surplus oxygen yield.',
    },
    {
      id: 'subterra-b02',
      code: 'ARC-09',
      timestamp: '19:52 CYCLE',
      category: 'ANOMALY',
      headline: 'UNCATALOGUED ACOUSTIC BLEED ON CH 01',
      body: 'Archive Pavilion sensors detected low-frequency wave interference from an unregistered coastal carrier. Engineers advised to monitor.',
    },
  ],
  spawn: {
    position: [0, 1.72, 22],
    yaw: 0,
    pitch: 0.06,
  },
  SceneComponent: SubterraSpireScene,
};
