import * as THREE from 'three';
import { createCanvasTexture } from '../../../world-engine/systems';

export interface SubterraTextureSet {
  plazaMap: THREE.CanvasTexture;
  plazaEmissive: THREE.CanvasTexture;
  towerFacadeMap: THREE.CanvasTexture;
  towerEmissiveMap: THREE.CanvasTexture;
  pavilionWallMap: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Colorful futuristic procedural textures built using the reusable
 * world-engine `createCanvasTexture` system (full RGB — zero monochrome constraint).
 */
export function createSubterraTextures(): SubterraTextureSet {
  // 1. Dark polished slate plaza with subtle teal/amber transit grid seams
  const plazaMap = createCanvasTexture(
    (ctx, size) => {
      ctx.fillStyle = '#111a28';
      ctx.fillRect(0, 0, size, size);

      const cells = 4;
      const step = size / cells;
      for (let y = 0; y < cells; y++) {
        for (let x = 0; x < cells; x++) {
          const shade = (x + y) % 2 === 0 ? '#162235' : '#121d2d';
          ctx.fillStyle = shade;
          ctx.fillRect(x * step + 4, y * step + 4, step - 8, step - 8);
        }
      }

      // Subtle bevel lines
      ctx.strokeStyle = '#1f3149';
      ctx.lineWidth = 3;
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
    { size: 512, repeatX: 16, repeatY: 16, isColor: true }
  );

  const plazaEmissive = createCanvasTexture(
    (ctx, size) => {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, size, size);
      // Thin recessed cyan light channels on outer tile borders
      ctx.strokeStyle = '#008a8c';
      ctx.lineWidth = 2;
      ctx.strokeRect(2, 2, size - 4, size - 4);
      ctx.fillStyle = '#ff8c3a';
      ctx.fillRect(size / 2 - 4, size / 2 - 4, 8, 8);
    },
    { size: 256, repeatX: 16, repeatY: 16, isColor: true }
  );

  // 2. Megablock brutalist concrete facade with vibrant amber, cyan & coral window strips
  const makeTower = (emissiveOnly: boolean) =>
    createCanvasTexture(
      (ctx, size) => {
        ctx.fillStyle = emissiveOnly ? '#000000' : '#192231';
        ctx.fillRect(0, 0, size, size);

        if (!emissiveOnly) {
          // Horizontal concrete ribs
          for (let y = 0; y < size; y += 32) {
            ctx.fillStyle = y % 64 === 0 ? '#222e42' : '#141c29';
            ctx.fillRect(0, y, size, 6);
          }
        }

        const palette = ['#ff9b42', '#00d8cc', '#ff4f79', '#ffd166', '#38b6ff'];
        let seed = 42;
        const nextRand = () => {
          seed = (seed * 1664525 + 1013904223) >>> 0;
          return seed / 4294967296;
        };

        for (let row = 0; row < 16; row++) {
          const y = row * 32 + 10;
          for (let col = 0; col < 12; col++) {
            const r = nextRand();
            if (r > 0.42) {
              const c = palette[Math.floor(nextRand() * palette.length)];
              ctx.fillStyle = emissiveOnly ? c : c;
              ctx.fillRect(col * 42 + 6, y, 28, 12);
            } else if (!emissiveOnly) {
              ctx.fillStyle = '#0c131f';
              ctx.fillRect(col * 42 + 6, y, 28, 12);
            }
          }
        }
      },
      { size: 512, repeatX: 2, repeatY: 3, isColor: true }
    );

  const towerFacadeMap = makeTower(false);
  const towerEmissiveMap = makeTower(true);

  // 3. Brushed architectural concrete for the enterable Archive Pavilion
  const pavilionWallMap = createCanvasTexture(
    (ctx, size) => {
      ctx.fillStyle = '#243044';
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 6; i++) {
        const x = (i * size) / 6;
        ctx.fillStyle = i % 2 === 0 ? '#2b3950' : '#202b3d';
        ctx.fillRect(x, 0, size / 6 - 3, size);
      }
      // Subtle cyan horizontal dado stripe
      ctx.fillStyle = '#00b8b0';
      ctx.fillRect(0, size * 0.72, size, 10);
    },
    { size: 512, repeatX: 2, repeatY: 1, isColor: true }
  );

  return {
    plazaMap,
    plazaEmissive,
    towerFacadeMap,
    towerEmissiveMap,
    pavilionWallMap,
    dispose: () => {
      plazaMap.dispose();
      plazaEmissive.dispose();
      towerFacadeMap.dispose();
      towerEmissiveMap.dispose();
      pavilionWallMap.dispose();
    },
  };
}
