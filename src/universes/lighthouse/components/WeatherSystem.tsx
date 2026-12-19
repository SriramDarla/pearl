import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { mulberry32 } from '../../../engine/simulation';

interface WeatherSystemProps {
  rainCount: number;
  baseFogDensity: number;
  onLightning?: () => void;
}

const skyVertexShader = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const skyFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uLightning;
  varying vec3 vWorldDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.12);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += noise(p) * a;
      p *= 2.06;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float elev = clamp(dir.y, 0.0, 1.0);

    // Bright misty silver horizon fading up into brooding overcast slate
    float horizonLum = 0.68;
    float zenithLum = 0.16;
    float baseLum = mix(horizonLum, zenithLum, pow(elev, 0.58));

    // Rolling storm clouds
    vec2 cloudUv = dir.xz / (elev + 0.24) * 1.45 + vec2(uTime * 0.018, uTime * 0.009);
    float c1 = fbm(cloudUv);
    float c2 = fbm(cloudUv * 2.1 - vec2(uTime * 0.012, 0.0));
    float clouds = smoothstep(0.28, 0.85, c1 * 0.65 + c2 * 0.35);

    float lum = mix(baseLum, baseLum * (0.48 + 0.52 * c1), smoothstep(0.02, 0.35, elev));
    lum += clouds * 0.12 * (1.0 - elev * 0.45);

    // Subtle distant backlit glow behind the lighthouse headland
    vec3 glowDir = normalize(vec3(-0.18, 0.22, -0.96));
    float glow = pow(max(dot(dir, glowDir), 0.0), 8.0);
    lum += glow * 0.14;

    // Distant lightning illumination across storm clouds
    lum += uLightning * (0.28 + 0.38 * clouds);

    // Blend seamlessly into lower horizon fog
    lum = mix(horizonLum + uLightning * 0.2, lum, smoothstep(-0.04, 0.12, dir.y));

    gl_FragColor = vec4(vec3(clamp(lum, 0.05, 0.94)), 1.0);
  }
`;

export function WeatherSystem({ rainCount, baseFogDensity, onLightning }: WeatherSystemProps) {
  const { scene, camera } = useThree();
  const skyMatRef = useRef<THREE.ShaderMaterial>(null);
  const rainRef = useRef<THREE.Points>(null);
  const mistGroupRef = useRef<THREE.Group>(null);
  const nextLightningTime = useRef(18 + Math.random() * 18);
  const lightningLevel = useRef(0);

  const skyUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uLightning: { value: 0 },
    }),
    []
  );

  // Soft radial mist texture for drifting coastal fog banks
  const mistTexture = useMemo(() => {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(205,205,205,0.42)');
    grad.addColorStop(0.45, 'rgba(188,188,188,0.2)');
    grad.addColorStop(1, 'rgba(170,170,170,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  const mistBanks = useMemo(() => {
    const rand = mulberry32(4242);
    return Array.from({ length: 16 }).map((_, i) => ({
      x: (rand() - 0.5) * 115,
      y: 2.2 + rand() * 5.8,
      z: -92 + rand() * 108,
      scaleX: 28 + rand() * 34,
      scaleY: 8 + rand() * 9,
      speed: 0.9 + rand() * 1.4,
      opacity: 0.14 + rand() * 0.14,
      phase: i * 1.7,
    }));
  }, []);

  // Wind-driven rain / sea spray particle field following the player
  const rainGeo = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(rainCount * 3);
    const rand = mulberry32(8080);
    for (let i = 0; i < rainCount; i++) {
      positions[i * 3] = (rand() - 0.5) * 58;
      positions[i * 3 + 1] = rand() * 28;
      positions[i * 3 + 2] = (rand() - 0.5) * 58;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return geo;
  }, [rainCount]);

  useEffect(() => {
    return () => {
      mistTexture.dispose();
      rainGeo.dispose();
    };
  }, [mistTexture, rainGeo]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    // Occasional distant lightning flash
    if (t >= nextLightningTime.current) {
      lightningLevel.current = 0.85;
      nextLightningTime.current = t + 26 + Math.random() * 32;
      onLightning?.();
    } else {
      lightningLevel.current = Math.max(0, lightningLevel.current - dt * 2.4);
    }

    scene.userData.lightningFlash = lightningLevel.current;

    if (skyMatRef.current) {
      skyMatRef.current.uniforms.uTime.value = t;
      skyMatRef.current.uniforms.uLightning.value = lightningLevel.current;
    }

    // Subtle dynamic fog breathing so the lighthouse emerges and recedes slightly
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.density = baseFogDensity + Math.sin(t * 0.08) * 0.0011;
    }

    // Drift low coastal mist layers slowly across the headland
    if (mistGroupRef.current) {
      mistGroupRef.current.children.forEach((child, idx) => {
        const bank = mistBanks[idx];
        if (!bank) return;
        child.position.x = ((bank.x + t * bank.speed + 80) % 160) - 80;
        child.position.y = bank.y + Math.sin(t * 0.25 + bank.phase) * 0.65;
      });
    }

    // Move rain/spray particles relative to player camera
    if (rainRef.current) {
      const attr = rainRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const cx = camera.position.x;
      const cz = camera.position.z;
      for (let i = 0; i < attr.count; i++) {
        let px = attr.getX(i) + 4.5 * dt;
        let py = attr.getY(i) - 18.5 * dt;
        let pz = attr.getZ(i) + 1.4 * dt;

        if (py < 0) py += 28;
        if (px > 29) px -= 58;
        if (pz > 29) pz -= 58;
        if (pz < -29) pz += 58;

        attr.setXYZ(i, px, py, pz);
      }
      attr.needsUpdate = true;
      rainRef.current.position.set(cx, 0, cz);
    }
  });

  return (
    <group name="weather-system">
      {/* Overcast monochrome sky dome */}
      <mesh scale={[280, 280, 280]}>
        <sphereGeometry args={[1, 32, 20]} />
        <shaderMaterial
          ref={skyMatRef}
          vertexShader={skyVertexShader}
          fragmentShader={skyFragmentShader}
          uniforms={skyUniforms}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Drifting low sea-mist planes */}
      <group ref={mistGroupRef}>
        {mistBanks.map((bank, i) => (
          <mesh key={i} position={[bank.x, bank.y, bank.z]}>
            <planeGeometry args={[bank.scaleX, bank.scaleY]} />
            <meshBasicMaterial
              map={mistTexture}
              transparent
              opacity={bank.opacity}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
      </group>

      {/* Wind-swept rain / sea spray */}
      <points ref={rainRef} geometry={rainGeo}>
        <pointsMaterial
          color="#cfcfcf"
          size={0.14}
          transparent
          opacity={0.32}
          depthWrite={false}
        />
      </points>
    </group>
  );
}
