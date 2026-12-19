import { lazy } from 'react';
import type { UniverseDefinition } from '../../engine/types';

const WhiteCityScene = lazy(() =>
  import('./WhiteCityScene').then((m) => ({ default: m.WhiteCityScene }))
);

export const WHITE_CITY_UNIVERSE: UniverseDefinition = {
  id: 'white-city',
  channel: '03',
  title: 'THE WHITE CITY',
  subtitle: 'Connected World 001 · The Plaza',
  frequency: '312.60 MHz',
  status: 'SIGNAL LOCKED',
  yearHint: 'UNDATED',
  monochrome: false,
  previewSummary:
    'A blank-canvas storybook town in the soft, chunky style of Messenger: plain white rounded houses you can all walk into, explored behind a round-headed featureless white figure.',
  previewRenderer: (ctx, w, h, t) => {
    // Soft gradient sky
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#9fcdea');
    sky.addColorStop(0.7, '#f3f7fb');
    sky.addColorStop(1, '#f3f7fb');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Drifting round clouds
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 3; i++) {
      const cx = ((t * 6 + i * w * 0.42) % (w * 1.3)) - w * 0.15;
      const cy = h * (0.16 + i * 0.09);
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.ellipse(cx + k * 16, cy + Math.abs(k) * 2, 20 - Math.abs(k) * 4, 11, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Island lip
    ctx.fillStyle = '#f5f3ee';
    ctx.fillRect(0, h * 0.74, w, h * 0.26);

    // Squat rounded white houses with big soft roofs
    const houses = [
      { x: 0.1, bw: 0.18, bh: 0.2, roof: 'tri' },
      { x: 0.32, bw: 0.16, bh: 0.26, roof: 'dome' },
      { x: 0.56, bw: 0.18, bh: 0.2, roof: 'tri' },
      { x: 0.78, bw: 0.14, bh: 0.28, roof: 'dome' },
    ];
    for (const b of houses) {
      const x = w * b.x;
      const bw = w * b.bw;
      const bh = h * b.bh;
      const y = h * 0.74 - bh;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(x, y, bw, bh, 6);
      ctx.fill();
      ctx.fillStyle = '#eceef2';
      ctx.fillRect(x, h * 0.74 - 5, bw, 5);
      ctx.fillStyle = '#f1efe9';
      ctx.beginPath();
      if (b.roof === 'tri') {
        ctx.moveTo(x - 5, y + 2);
        ctx.lineTo(x + bw / 2, y - bh * 0.55);
        ctx.lineTo(x + bw + 5, y + 2);
      } else {
        ctx.ellipse(x + bw / 2, y + 2, bw / 2 + 2, bh * 0.6, 0, Math.PI, 0);
      }
      ctx.fill();
      // open doorway
      ctx.fillStyle = '#dfe4ea';
      ctx.beginPath();
      ctx.roundRect(x + bw / 2 - 5, h * 0.74 - 18, 10, 18, [5, 5, 0, 0]);
      ctx.fill();
    }

    // Tiny blank chibi: big round head, egg body
    const ax = w * 0.5 + Math.sin(t * 0.9) * w * 0.08;
    const ay = h * 0.86;
    ctx.fillStyle = 'rgba(30,36,46,0.14)';
    ctx.beginPath();
    ctx.ellipse(ax, ay + 1, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#c9ced6';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(ax, ay - 8, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ax, ay - 21, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  },
  broadcasts: [
    {
      id: 'white-city-b01',
      code: 'CW-01',
      timestamp: '08:12 LOCAL',
      category: 'TRANSMISSION',
      headline: 'CHANNEL 03 LOCKED — THE PLAZA',
      body: 'Static cleared over a round white plaza. A ring of squat white houses faces a single fountain. Every door is open.',
    },
    {
      id: 'white-city-b02',
      code: 'CW-02',
      timestamp: '08:19 LOCAL',
      category: 'BULLETIN',
      headline: 'ZERO INHABITANTS DETECTED',
      body: 'No wind, no traffic, no broadcast voice. Only a single blank figure with a very round head, waiting by the fountain.',
    },
  ],
  spawn: {
    position: [0, 0, 11],
    yaw: 0,
    pitch: 0.42,
  },
  SceneComponent: WhiteCityScene,
};
