import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface PartOptions {
  rx?: number;
  ry?: number;
  rz?: number;
  sx?: number;
  sy?: number;
  sz?: number;
  /** Base colour. White-ish by default. */
  tone?: THREE.ColorRepresentation;
  /** 0..1 strength of the baked ground-contact darkening (soft fake ambient occlusion). */
  ao?: number;
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _c = new THREE.Color();

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/**
 * Collects transformed primitives and merges them into ONE BufferGeometry with
 * baked vertex colours (soft darkening near the ground = cheap painterly AO).
 * One draw call per building / prop instead of dozens of meshes.
 */
export class Mesher {
  private parts: THREE.BufferGeometry[] = [];

  add(geo: THREE.BufferGeometry, x: number, y: number, z: number, o: PartOptions = {}): this {
    _e.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0);
    _q.setFromEuler(_e);
    _p.set(x, y, z);
    _s.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
    _m.compose(_p, _q, _s);

    let g = geo.index ? geo.toNonIndexed() : geo;
    if (g === geo) g = geo.clone();
    geo.dispose();
    g.applyMatrix4(_m);
    g.deleteAttribute('uv');

    const pos = g.getAttribute('position');
    const colors = new Float32Array(pos.count * 3);
    _c.set(o.tone ?? '#fbfaf7');
    const ao = o.ao ?? 0.22;
    for (let i = 0; i < pos.count; i++) {
      const f = 1 - ao * (1 - smoothstep(0, 2.8, pos.getY(i)));
      colors[i * 3] = _c.r * f;
      colors[i * 3 + 1] = _c.g * f;
      colors[i * 3 + 2] = _c.b * f;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.parts.push(g);
    return this;
  }

  box(sx: number, sy: number, sz: number, x: number, y: number, z: number, o: PartOptions = {}): this {
    return this.add(new THREE.BoxGeometry(sx, sy, sz), x, y, z, o);
  }

  build(): THREE.BufferGeometry {
    const merged = mergeGeometries(this.parts, false);
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    if (!merged) throw new Error('Mesher: nothing to merge');
    merged.computeBoundingSphere();
    return merged;
  }
}
