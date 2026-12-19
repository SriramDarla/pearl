import type * as THREE from 'three';
import { createCanvasTexture } from '../../../world-engine/systems';

export interface WhiteCityTextureSet {
  plasterMap: THREE.CanvasTexture;
  pavingMap: THREE.CanvasTexture;
  aoDiscMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Lightweight procedural textures for CH 03 — The White City only.
 * Gives flat plaster facades and courtyard stone a soft, tactile
 * Messenger-inspired paper/plaster warmth at near-zero memory cost.
 */
export function createWhiteCityTextures(): WhiteCityTextureSet {
  const plasterMap = createCanvasTexture(
    (ctx, size) => {
      ctx.fillStyle = '#fcfbf8';
      ctx.fillRect(0, 0, size, size);

      // Very subtle tonal plaster blotches & fine tooth
      let seed = 104729;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      for (let i = 0; i < 60; i++) {
        const cx = rand() * size;
        const cy = rand() * size;
        const r = 18 + rand() * 56;
        const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
        const dark = rand() > 0.45;
        g.addColorStop(0, dark ? 'rgba(218,220,224,0.16)' : 'rgba(255,255,255,0.18)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      }

      // Fine matte grain specks
      for (let i = 0; i < 2400; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const a = 0.03 + rand() * 0.04;
        ctx.fillStyle = rand() > 0.5 ? `rgba(180,185,192,${a})` : `rgba(255,255,255,${a})`;
        ctx.fillRect(x, y, 2, 2);
      }
    },
    { size: 256, repeatX: 2, repeatY: 2, isColor: true }
  );

  const pavingMap = createCanvasTexture(
    (ctx, size) => {
      ctx.fillStyle = '#f0f1f4';
      ctx.fillRect(0, 0, size, size);

      // Large subtle limestone flagstones
      const cells = 4;
      const step = size / cells;
      let seed = 31337;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      for (let y = 0; y < cells; y++) {
        for (let x = 0; x < cells; x++) {
          const v = 232 + Math.floor(rand() * 14);
          ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
          ctx.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);
        }
      }

      ctx.strokeStyle = 'rgba(186,194,204,0.35)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= cells; i++) {
        const p = i * step;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(size, p);
        ctx.stroke();
      }
    },
    { size: 256, repeatX: 18, repeatY: 18, isColor: true }
  );

  // Soft radial contact-shadow disc texture for grounded buildings & trees
  const aoDiscMap = createCanvasTexture(
    (ctx, size) => {
      const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size / 2);
      g.addColorStop(0, 'rgba(32, 38, 48, 0.28)');
      g.addColorStop(0.55, 'rgba(32, 38, 48, 0.12)');
      g.addColorStop(1, 'rgba(32, 38, 48, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    },
    { size: 128, repeatX: 1, repeatY: 1, isColor: true }
  );

  return {
    plasterMap,
    pavingMap,
    aoDiscMap,
    dispose: () => {
      plasterMap.dispose();
      pavingMap.dispose();
      aoDiscMap.dispose();
    },
  };
}
