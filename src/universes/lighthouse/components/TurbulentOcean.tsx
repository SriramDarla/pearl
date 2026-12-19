import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { clamp } from '../../../engine/simulation';
import { getIslandHeight } from '../heightmap';

interface TurbulentOceanProps {
  segments: number;
  fogColor: string;
  fogDensity: number;
}

const oceanVertexShader = /* glsl */ `
  attribute float aShore;
  uniform float uTime;

  varying float vWaveHeight;
  varying float vShore;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  // Layered directional wave sum (Gerstner-inspired vertical & slight lateral chop)
  float waveSum(vec2 p, float t, float openSeaFactor) {
    float w1 = sin(dot(p, vec2(0.11, 0.08)) + t * 1.15) * 0.62;
    float w2 = sin(dot(p, vec2(-0.07, 0.14)) + t * 0.92) * 0.48;
    float w3 = sin(dot(p, vec2(0.21, -0.15)) + t * 1.65) * 0.24;
    float w4 = sin(dot(p, vec2(-0.29, -0.22)) + t * 2.18) * 0.14;
    float chop = sin(p.x * 0.48 + t * 2.6) * cos(p.y * 0.42 - t * 2.1) * 0.09;
    return (w1 + w2 + w3 + w4 + chop) * (0.42 + openSeaFactor * 0.85);
  }

  void main() {
    vec4 worldBase = modelMatrix * vec4(position, 1.0);
    float openSea = clamp(1.0 - aShore * 0.72, 0.25, 1.0);

    float h = waveSum(worldBase.xz, uTime, openSea);
    float eps = 0.45;
    float hx = waveSum(worldBase.xz + vec2(eps, 0.0), uTime, openSea);
    float hz = waveSum(worldBase.xz + vec2(0.0, eps), uTime, openSea);

    vec3 displaced = position;
    displaced.y += h;

    vec3 n = normalize(vec3(h - hx, eps * 0.85, h - hz));
    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);

    vWaveHeight = h;
    vShore = aShore;
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * n);

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const oceanFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform vec3 uLightDir;
  uniform float uLightning;

  varying float vWaveHeight;
  varying float vShore;
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uLightDir);

    // Subtle animated surface ripples for close-up detail
    float r1 = noise(vWorldPos.xz * 0.55 + vec2(uTime * 0.45, uTime * 0.22));
    float r2 = noise(vWorldPos.xz * 1.35 - vec2(uTime * 0.6, -uTime * 0.35));
    float ripple = (r1 * 0.6 + r2 * 0.4) - 0.5;
    N = normalize(N + vec3(ripple * 0.14, 0.0, ripple * 0.14));

    // Overcast monochrome Fresnel reflectance
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 3.2);

    // Deep cold black-graphite sea base transitioning to pale slate reflections
    float deepLum = mix(0.032, 0.075, smoothstep(-0.6, 0.8, vWaveHeight));
    float skyReflectLum = 0.42 + uLightning * 0.45;
    float lum = mix(deepLum, skyReflectLum, fresnel * 0.72);

    // Soft diffuse & silver specular glints on wave crests
    float diff = max(dot(N, L), 0.0);
    lum += diff * 0.085;

    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 42.0);
    lum += spec * (0.28 + uLightning * 0.35);

    // Whitecaps on tall turbulent crests
    float foamNoise = noise(vWorldPos.xz * 0.42 + vec2(uTime * 0.25, -uTime * 0.18));
    float crestFoam = smoothstep(0.46, 1.02, vWaveHeight + foamNoise * 0.28);

    // Breaking foam band near rocky coastline
    float shoreWave = sin(vShore * 22.0 - uTime * 2.4 + foamNoise * 4.2) * 0.5 + 0.5;
    float shoreFoam = smoothstep(0.32, 0.86, vShore) * (0.45 + 0.55 * shoreWave) * smoothstep(0.18, 0.78, foamNoise + vShore * 0.55);

    float foam = clamp(crestFoam * 0.58 + shoreFoam * 0.82, 0.0, 0.92);
    lum = mix(lum, 0.74 + foamNoise * 0.14, foam);

    // Exponential squared atmospheric fog matching scene fog
    float dist = length(cameraPosition - vWorldPos);
    float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
    float fogLum = dot(uFogColor, vec3(0.2126, 0.7152, 0.0722));
    lum = mix(lum, fogLum, clamp(fogFactor, 0.0, 1.0));

    gl_FragColor = vec4(vec3(lum), 1.0);
  }
`;

export function TurbulentOcean({ segments, fogColor, fogDensity }: TurbulentOceanProps) {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const size = 460;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position as THREE.BufferAttribute;
    const shore = new Float32Array(pos.count);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const terrainH = getIslandHeight(x, z);
      // 1 near rocks/coastline (terrain height approaching 0), 0 in deep open sea
      shore[i] = clamp(1 - Math.abs(terrainH - 0.1) / 5.2, 0, 1);
    }

    geo.setAttribute('aShore', new THREE.BufferAttribute(shore, 1));
    return geo;
  }, [segments]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uFogColor: { value: new THREE.Color(fogColor) },
      uFogDensity: { value: fogDensity },
      uLightDir: { value: new THREE.Vector3(-0.35, 0.52, -0.78).normalize() },
      uLightning: { value: 0 },
    }),
    [fogColor, fogDensity]
  );

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useFrame((state) => {
    if (matRef.current) {
      matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
      const lightningFlash = (state.scene.userData.lightningFlash as number | undefined) ?? 0;
      matRef.current.uniforms.uLightning.value = lightningFlash;
      matRef.current.uniforms.uFogDensity.value =
        fogDensity + Math.sin(state.clock.elapsedTime * 0.08) * 0.0012;
    }
  });

  return (
    <mesh geometry={geometry} position={[0, 0.05, 0]} name="turbulent-ocean">
      <shaderMaterial
        ref={matRef}
        vertexShader={oceanVertexShader}
        fragmentShader={oceanFragmentShader}
        uniforms={uniforms}
      />
    </mesh>
  );
}
