import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { COTTAGE_POS, LIGHTHOUSE_POS, getIslandHeight } from '../heightmap';
import type { MonochromeTextureSet } from '../textures';

interface LighthouseTowerProps {
  textures: MonochromeTextureSet;
}

const beamVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const beamFragmentShader = /* glsl */ `
  uniform float uIntensity;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;

  void main() {
    vec3 viewDir = normalize(vViewPos);
    // Soft edge falloff so beam reads as volumetric mist, not a hard cone
    float edge = pow(abs(dot(normalize(vNormal), viewDir)), 1.6);
    float distFade = pow(1.0 - vUv.y, 1.65);
    float tipFade = smoothstep(0.0, 0.08, vUv.y);
    float alpha = edge * distFade * tipFade * uIntensity;
    gl_FragColor = vec4(vec3(0.95), alpha);
  }
`;

export function LighthouseTower({ textures }: LighthouseTowerProps) {
  const rotorRef = useRef<THREE.Group>(null);
  const beamMatRef = useRef<THREE.ShaderMaterial>(null);

  const groundY = useMemo(() => getIslandHeight(LIGHTHOUSE_POS[0], LIGHTHOUSE_POS[1]), []);
  const cottageGroundY = useMemo(() => getIslandHeight(COTTAGE_POS[0], COTTAGE_POS[1]), []);

  const beamGeo = useMemo(() => {
    const geo = new THREE.ConeGeometry(8.5, 68, 28, 1, true);
    // Move apex to origin and orient along +Z
    geo.translate(0, -34, 0);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, []);

  const beamUniforms = useMemo(() => ({ uIntensity: { value: 0.24 } }), []);

  // Gallery iron railing stanchions (24 around circumference)
  const stanchions = useMemo(() => {
    const arr: Array<[number, number, number]> = [];
    const count = 24;
    const r = 4.08;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      arr.push([Math.cos(a) * r, 0, Math.sin(a) * r]);
    }
    return arr;
  }, []);

  // Curved dry-stone perimeter wall segments south of headland
  const wallSegments = useMemo(() => {
    const segs: Array<{ x: number; z: number; rot: number; len: number; y: number }> = [];
    const count = 10;
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const angle = Math.PI * 0.22 + t * Math.PI * 0.56;
      const r = 13.8;
      const x = LIGHTHOUSE_POS[0] + Math.cos(angle) * r;
      const z = LIGHTHOUSE_POS[1] + Math.sin(angle) * r;
      // Leave a natural walkway gap near center-south
      if (i === 4 || i === 5) continue;
      segs.push({
        x,
        z,
        rot: -angle + Math.PI / 2,
        len: 2.9,
        y: getIslandHeight(x, z),
      });
    }
    return segs;
  }, []);

  useEffect(() => {
    return () => {
      beamGeo.dispose();
    };
  }, [beamGeo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (rotorRef.current) {
      rotorRef.current.rotation.y += dt * 0.24;
    }
    if (beamMatRef.current) {
      // Subtle atmospheric beam breathing as mist rolls across the optic
      beamMatRef.current.uniforms.uIntensity.value =
        0.2 + Math.sin(state.clock.elapsedTime * 0.7) * 0.045;
    }
  });

  const towerBaseY = groundY - 0.5;
  const lanternY = towerBaseY + 26.8;

  return (
    <group name="lighthouse-complex">
      {/* === MAIN LIGHTHOUSE TOWER === */}
      <group position={[LIGHTHOUSE_POS[0], towerBaseY, LIGHTHOUSE_POS[1]]}>
        {/* Dressed stone foundation plinth */}
        <mesh position={[0, 1.4, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[4.85, 5.45, 3.2, 24]} />
          <meshStandardMaterial
            color="#555555"
            map={textures.rockMap}
            bumpMap={textures.rockBump}
            bumpScale={0.22}
            roughness={0.9}
          />
        </mesh>

        {/* Primary tapered masonry shaft */}
        <mesh position={[0, 13.8, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.82, 4.35, 22.8, 32]} />
          <meshStandardMaterial
            color="#bdbdbd"
            map={textures.masonryMap}
            bumpMap={textures.masonryBump}
            roughnessMap={textures.masonryRough}
            bumpScale={0.18}
            roughness={0.86}
            metalness={0.04}
          />
        </mesh>

        {/* Dark weathered lower plinth band */}
        <mesh position={[0, 4.2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[4.26, 4.36, 2.2, 32]} />
          <meshStandardMaterial
            color="#666666"
            map={textures.masonryMap}
            bumpMap={textures.masonryBump}
            bumpScale={0.2}
            roughness={0.92}
          />
        </mesh>

        {/* Mid-height weathered iron-band / stone string course */}
        <mesh position={[0, 15.2, 0]} castShadow>
          <cylinderGeometry args={[3.56, 3.62, 0.42, 32]} />
          <meshStandardMaterial color="#3c3c3c" roughness={0.82} metalness={0.25} />
        </mesh>

        {/* Recessed arched entrance frame facing south */}
        <group position={[0, 3.55, 4.18]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.3, 3.6, 0.9]} />
            <meshStandardMaterial
              color="#4a4a4a"
              map={textures.rockMap}
              roughness={0.9}
            />
          </mesh>
          <mesh position={[0, -0.2, 0.25]}>
            <boxGeometry args={[1.38, 2.75, 0.6]} />
            <meshStandardMaterial
              color="#1f1f1f"
              map={textures.woodMap}
              bumpMap={textures.woodBump}
              bumpScale={0.12}
              roughness={0.88}
            />
          </mesh>
        </group>

        {/* Narrow recessed staircase slit windows */}
        {[9.2, 13.6, 18.0, 22.1].map((wy, i) => {
          const angle = i * 0.85 + 0.15;
          const r = 4.18 - ((wy - 3) / 22) * 1.35;
          return (
            <mesh
              key={wy}
              position={[Math.sin(angle) * r, wy, Math.cos(angle) * r]}
              rotation={[0, angle, 0]}
            >
              <boxGeometry args={[0.42, 1.15, 0.26]} />
              <meshStandardMaterial color="#0e0e0e" roughness={0.9} />
            </mesh>
          );
        })}

        {/* Corbeled stepped cornice supporting gallery */}
        <mesh position={[0, 24.9, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[4.25, 2.86, 1.25, 32]} />
          <meshStandardMaterial
            color="#4c4c4c"
            map={textures.masonryMap}
            roughness={0.9}
          />
        </mesh>

        {/* Gallery walkway deck */}
        <mesh position={[0, 25.62, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[4.35, 4.3, 0.35, 32]} />
          <meshStandardMaterial color="#2a2a2a" roughness={0.84} metalness={0.35} />
        </mesh>

        {/* Circular wrought-iron gallery railing */}
        <group position={[0, 25.8, 0]}>
          {stanchions.map(([sx, sy, sz], i) => (
            <mesh key={i} position={[sx, sy + 0.62, sz]}>
              <cylinderGeometry args={[0.045, 0.045, 1.25, 6]} />
              <meshStandardMaterial color="#1d1d1d" roughness={0.65} metalness={0.6} />
            </mesh>
          ))}
          <mesh position={[0, 1.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[4.08, 0.055, 8, 48]} />
            <meshStandardMaterial color="#1d1d1d" roughness={0.65} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.65, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[4.08, 0.04, 8, 48]} />
            <meshStandardMaterial color="#1d1d1d" roughness={0.65} metalness={0.6} />
          </mesh>
        </group>

        {/* Watch room iron base */}
        <mesh position={[0, 26.25, 0]} castShadow>
          <cylinderGeometry args={[2.55, 2.65, 1.3, 24]} />
          <meshStandardMaterial color="#252525" roughness={0.72} metalness={0.5} />
        </mesh>

        {/* Glass lantern room */}
        <mesh position={[0, 28.15, 0]}>
          <cylinderGeometry args={[2.32, 2.32, 2.75, 20]} />
          <meshStandardMaterial
            color="#d9d9d9"
            emissive="#e8e8e8"
            emissiveIntensity={0.85}
            transparent
            opacity={0.72}
            roughness={0.18}
            metalness={0.2}
          />
        </mesh>

        {/* Vertical iron lantern mullions */}
        {Array.from({ length: 10 }).map((_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(a) * 2.36, 28.15, Math.sin(a) * 2.36]}
            >
              <cylinderGeometry args={[0.055, 0.055, 2.85, 6]} />
              <meshStandardMaterial color="#171717" roughness={0.6} metalness={0.7} />
            </mesh>
          );
        })}

        {/* Domed iron cupola roof */}
        <mesh position={[0, 29.5, 0]} castShadow>
          <sphereGeometry args={[2.46, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#1e1e1e" roughness={0.58} metalness={0.65} />
        </mesh>

        {/* Ventilator ball & lightning finial */}
        <mesh position={[0, 32.15, 0]}>
          <sphereGeometry args={[0.38, 12, 12]} />
          <meshStandardMaterial color="#222222" roughness={0.5} metalness={0.75} />
        </mesh>
        <mesh position={[0, 33.15, 0]}>
          <cylinderGeometry args={[0.03, 0.07, 1.85, 8]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.5} metalness={0.8} />
        </mesh>
      </group>

      {/* === ROTATING LANTERN OPTIC & VOLUMETRIC FOG BEAMS === */}
      <group ref={rotorRef} position={[LIGHTHOUSE_POS[0], lanternY + 1.35, LIGHTHOUSE_POS[1]]}>
        <mesh>
          <sphereGeometry args={[0.85, 16, 16]} />
          <meshBasicMaterial color="#f5f5f5" />
        </mesh>

        <pointLight
          color="#f2f2f2"
          intensity={140}
          distance={90}
          decay={2}
        />

        {/* Primary forward volumetric beam */}
        <mesh geometry={beamGeo}>
          <shaderMaterial
            ref={beamMatRef}
            vertexShader={beamVertexShader}
            fragmentShader={beamFragmentShader}
            uniforms={beamUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Secondary counter-beam */}
        <mesh geometry={beamGeo} rotation={[0, Math.PI, 0]}>
          <shaderMaterial
            vertexShader={beamVertexShader}
            fragmentShader={beamFragmentShader}
            uniforms={beamUniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>

      {/* === ATTACHED KEEPER'S STONE COTTAGE === */}
      <group
        position={[COTTAGE_POS[0], cottageGroundY - 0.3, COTTAGE_POS[1]]}
        rotation={[0, 0.22, 0]}
      >
        {/* Main masonry walls */}
        <mesh position={[0, 2.25, 0]} castShadow receiveShadow>
          <boxGeometry args={[9.2, 4.5, 6.2]} />
          <meshStandardMaterial
            color="#8a8a8a"
            map={textures.masonryMap}
            bumpMap={textures.masonryBump}
            bumpScale={0.18}
            roughness={0.9}
          />
        </mesh>

        {/* Pitched slate roof */}
        <mesh position={[0, 5.45, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
          <coneGeometry args={[6.9, 2.55, 4]} />
          <meshStandardMaterial color="#272727" roughness={0.82} metalness={0.15} />
        </mesh>

        {/* Stone chimney */}
        <mesh position={[-3.2, 6.2, -1.2]} castShadow>
          <boxGeometry args={[1.15, 2.9, 1.15]} />
          <meshStandardMaterial color="#3c3c3c" map={textures.rockMap} roughness={0.94} />
        </mesh>

        {/* Recessed dark windows facing south */}
        {[-2.4, 2.4].map((wx) => (
          <mesh key={wx} position={[wx, 2.45, 3.12]}>
            <boxGeometry args={[1.25, 1.45, 0.14]} />
            <meshStandardMaterial color="#101010" roughness={0.35} metalness={0.4} />
          </mesh>
        ))}

        {/* Weathered timber door */}
        <mesh position={[0, 1.5, 3.12]}>
          <boxGeometry args={[1.18, 2.6, 0.16]} />
          <meshStandardMaterial
            color="#2b2b2b"
            map={textures.woodMap}
            bumpMap={textures.woodBump}
            bumpScale={0.12}
            roughness={0.88}
          />
        </mesh>
      </group>

      {/* === DRY-STONE CLIFFSIDE BOUNDARY WALL === */}
      {wallSegments.map((seg, i) => (
        <mesh
          key={i}
          position={[seg.x, seg.y + 0.52, seg.z]}
          rotation={[0, seg.rot, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[seg.len, 1.18, 0.62]} />
          <meshStandardMaterial
            color="#4c4c4c"
            map={textures.rockMap}
            bumpMap={textures.rockBump}
            bumpScale={0.2}
            roughness={0.92}
          />
        </mesh>
      ))}
    </group>
  );
}
