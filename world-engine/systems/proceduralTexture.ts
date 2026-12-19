import * as THREE from 'three';

export interface CanvasTextureOptions {
  size?: number;
  repeatX?: number;
  repeatY?: number;
  isColor?: boolean;
  anisotropy?: number;
  wrapS?: THREE.Wrapping;
  wrapT?: THREE.Wrapping;
}

/**
 * Generic offscreen canvas -> THREE.CanvasTexture builder.
 * Supports full-color, neon, painterly, metallic, or monochrome textures —
 * the caller supplies the drawing callback and owns all creative choices.
 */
export function createCanvasTexture(
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  options: CanvasTextureOptions = {}
): THREE.CanvasTexture {
  const {
    size = 512,
    repeatX = 1,
    repeatY = 1,
    isColor = true,
    anisotropy = 4,
    wrapS = THREE.RepeatWrapping,
    wrapT = THREE.RepeatWrapping,
  } = options;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    draw(ctx, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = wrapS;
  tex.wrapT = wrapT;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}
