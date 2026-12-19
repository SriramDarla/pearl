import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { clamp, fbm2D, smoothstep } from '../../../engine/simulation';
import { getIslandHeight, getTerrainSlope } from '../heightmap';
import type { MonochromeTextureSet } from '../textures';

interface TerrainProps {
  segments: number;
  textures: MonochromeTextureSet;
}

export function Terrain({ segments, textures }: TerrainProps) {
  const geometry = useMemo(() => {
    const size = 240;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getIslandHeight(x, z);
      pos.setY(i, y);

      const slope = getTerrainSlope(x, z);
      const n = fbm2D(x * 0.08, z * 0.08, 3, 2.0, 0.5, 911);

      // Strictly monochrome vertex tonal variation
      const wetBand = 1 - smoothstep(0.15, 2.3, y);
      const cliffBand = smoothstep(0.55, 1.35, slope);
      const dryHigh = smoothstep(3.2, 8.2, y) * (1 - cliffBand);

      let lum = 0.24 + n * 0.07; // base graphite shingle
      lum = lum * (1 - wetBand) + 0.095 * wetBand; // wet black basalt at tide line
      lum = lum * (1 - cliffBand * 0.6) + 0.14 * (cliffBand * 0.6); // dark cliff faces
      lum = lum * (1 - dryHigh * 0.45) + 0.36 * (dryHigh * 0.45); // weathered pale lichen/stone on headland

      // Darken the carved path slightly for natural visual leading line
      const spineT = clamp((16 - z) / 84, 0, 1);
      const spineCenterX = Math.sin(spineT * Math.PI) * -7.5 + 1.5 * (1 - spineT);
      if (z > -66 && z < 18 && y > 0.8) {
        const pathFactor = 1 - smoothstep(1.1, 3.0, Math.abs(x - spineCenterX));
        lum = lum * (1 - pathFactor * 0.35) + 0.31 * (pathFactor * 0.35);
      }

      const v = clamp(lum, 0.04, 0.55);
      colors[i * 3] = v;
      colors[i * 3 + 1] = v;
      colors[i * 3 + 2] = v;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [segments]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <mesh geometry={geometry} receiveShadow castShadow name="coastal-terrain">
      <meshStandardMaterial
        vertexColors
        map={textures.rockMap}
        bumpMap={textures.rockBump}
        bumpScale={0.28}
        roughness={0.86}
        metalness={0.08}
      />
    </mesh>
  );
}
