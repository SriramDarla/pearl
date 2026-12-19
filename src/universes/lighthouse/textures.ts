import * as THREE from 'three';
import { fbm2D, mulberry32 } from '../../engine/simulation';

/**
 * Procedural strictly-monochrome PBR texture generator.
 * Produces albedo (grayscale), roughness, and bump maps on offscreen canvases
 * with zero color cast.
 */

export interface MonochromeTextureSet {
  masonryMap: THREE.CanvasTexture;
  masonryBump: THREE.CanvasTexture;
  masonryRough: THREE.CanvasTexture;
  rockMap: THREE.CanvasTexture;
  rockBump: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTexture(canvas: HTMLCanvasElement, repeatX: number, repeatY: number, isColor: boolean): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createMasonryTextures(size = 512) {
  const [cMap, ctxMap] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);
  const [cRough, ctxRough] = makeCanvas(size);
  const rand = mulberry32(1904);

  // Base lime-washed weathered mortar
  ctxMap.fillStyle = '#484848';
  ctxMap.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#383838';
  ctxBump.fillRect(0, 0, size, size);
  ctxRough.fillStyle = '#dcdcdc';
  ctxRough.fillRect(0, 0, size, size);

  const rows = 16;
  const rowH = size / rows;

  for (let r = 0; r < rows; r++) {
    const cols = 6 + (r % 2);
    const offset = (r % 2) * (size / cols) * 0.5;
    for (let c = -1; c <= cols; c++) {
      const w = size / cols;
      const x = c * w + offset;
      const y = r * rowH;
      const pad = 2.2;

      const shade = Math.floor(148 + (rand() - 0.5) * 44 - (r < 3 ? 28 : 0));
      const bump = Math.floor(175 + (rand() - 0.5) * 50);
      const rough = Math.floor(185 + (rand() - 0.5) * 45);

      ctxMap.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctxMap.fillRect(x + pad, y + pad, w - pad * 2, rowH - pad * 2);

      ctxBump.fillStyle = `rgb(${bump},${bump},${bump})`;
      ctxBump.fillRect(x + pad, y + pad, w - pad * 2, rowH - pad * 2);

      ctxRough.fillStyle = `rgb(${rough},${rough},${rough})`;
      ctxRough.fillRect(x + pad, y + pad, w - pad * 2, rowH - pad * 2);

      // Subtle dark weather staining streaks inside stone
      if (rand() > 0.55) {
        const g = ctxMap.createLinearGradient(x, y, x, y + rowH);
        g.addColorStop(0, 'rgba(18,18,18,0.28)');
        g.addColorStop(1, 'rgba(18,18,18,0.0)');
        ctxMap.fillStyle = g;
        ctxMap.fillRect(x + pad, y + pad, w - pad * 2, rowH - pad * 2);
      }
    }
  }

  // Vertical rain & salt-drip streaking across tower
  for (let i = 0; i < 90; i++) {
    const sx = rand() * size;
    const sw = 1 + rand() * 5;
    const alpha = 0.05 + rand() * 0.14;
    const grad = ctxMap.createLinearGradient(sx, 0, sx, size * (0.4 + rand() * 0.6));
    grad.addColorStop(0, `rgba(22,22,22,${alpha})`);
    grad.addColorStop(1, 'rgba(22,22,22,0)');
    ctxMap.fillStyle = grad;
    ctxMap.fillRect(sx, 0, sw, size);
  }

  // Surface pitting & lime-wash flaking grain
  const img = ctxMap.getImageData(0, 0, size, size);
  const bumpImg = ctxBump.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const n = fbm2D(x * 0.04, y * 0.04, 3, 2.0, 0.5, 801) * 18;
      const v = Math.max(20, Math.min(235, img.data[idx] + n));
      img.data[idx] = v;
      img.data[idx + 1] = v;
      img.data[idx + 2] = v;

      const bv = Math.max(10, Math.min(245, bumpImg.data[idx] + n * 1.4));
      bumpImg.data[idx] = bv;
      bumpImg.data[idx + 1] = bv;
      bumpImg.data[idx + 2] = bv;
    }
  }
  ctxMap.putImageData(img, 0, 0);
  ctxBump.putImageData(bumpImg, 0, 0);

  return {
    map: configureTexture(cMap, 3, 5, true),
    bump: configureTexture(cBump, 3, 5, false),
    rough: configureTexture(cRough, 3, 5, false),
  };
}

function createRockTextures(size = 256) {
  const [cMap, ctxMap] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);

  const img = ctxMap.createImageData(size, size);
  const bImg = ctxBump.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const n1 = fbm2D(x * 0.035, y * 0.035, 4, 2.1, 0.5, 409);
      const n2 = fbm2D(x * 0.12, y * 0.12, 3, 2.0, 0.45, 509);
      const val = Math.max(18, Math.min(220, Math.floor(88 + n1 * 52 + n2 * 24)));
      const bVal = Math.max(0, Math.min(255, Math.floor(128 + n1 * 80 + n2 * 45)));

      img.data[idx] = val;
      img.data[idx + 1] = val;
      img.data[idx + 2] = val;
      img.data[idx + 3] = 255;

      bImg.data[idx] = bVal;
      bImg.data[idx + 1] = bVal;
      bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;
    }
  }
  ctxMap.putImageData(img, 0, 0);
  ctxBump.putImageData(bImg, 0, 0);

  return {
    map: configureTexture(cMap, 4, 4, true),
    bump: configureTexture(cBump, 4, 4, false),
  };
}

function createWoodTextures(size = 256) {
  const [cMap, ctxMap] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);
  const img = ctxMap.createImageData(size, size);
  const bImg = ctxBump.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const grain = Math.sin(x * 0.35 + fbm2D(x * 0.03, y * 0.015, 3, 2.0, 0.5, 611) * 8) * 0.5 + 0.5;
      const weather = fbm2D(x * 0.04, y * 0.04, 3, 2.0, 0.5, 719);
      const val = Math.max(24, Math.min(180, Math.floor(72 + grain * 42 + weather * 26)));
      const bVal = Math.max(0, Math.min(255, Math.floor(90 + grain * 110)));

      img.data[idx] = val;
      img.data[idx + 1] = val;
      img.data[idx + 2] = val;
      img.data[idx + 3] = 255;

      bImg.data[idx] = bVal;
      bImg.data[idx + 1] = bVal;
      bImg.data[idx + 2] = bVal;
      bImg.data[idx + 3] = 255;
    }
  }
  ctxMap.putImageData(img, 0, 0);
  ctxBump.putImageData(bImg, 0, 0);

  return {
    map: configureTexture(cMap, 1, 2, true),
    bump: configureTexture(cBump, 1, 2, false),
  };
}

export function createLighthouseTextures(): MonochromeTextureSet {
  const masonry = createMasonryTextures(512);
  const rock = createRockTextures(256);
  const wood = createWoodTextures(256);

  return {
    masonryMap: masonry.map,
    masonryBump: masonry.bump,
    masonryRough: masonry.rough,
    rockMap: rock.map,
    rockBump: rock.bump,
    woodMap: wood.map,
    woodBump: wood.bump,
    dispose: () => {
      masonry.map.dispose();
      masonry.bump.dispose();
      masonry.rough.dispose();
      rock.map.dispose();
      rock.bump.dispose();
      wood.map.dispose();
      wood.bump.dispose();
    },
  };
}
