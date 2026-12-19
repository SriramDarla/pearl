import { forwardRef, useMemo } from 'react';
import { Effect } from 'postprocessing';
import { Uniform } from 'three';

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uGrain;
  uniform float uVignette;
  uniform float uFlicker;
  uniform float uDistortion;
  uniform float uScratch;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float hash11(float p) {
    p = fract(p * 0.1031);
    p *= p + 33.33;
    p *= p + p;
    return fract(p);
  }

  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    // Subtle barrel lens distortion
    vec2 centered = uv - 0.5;
    float r2 = dot(centered, centered);
    vec2 distUv = centered * (1.0 + uDistortion * r2) + 0.5;

    // Very subtle gate weave (projector micro-drift)
    float weaveX = (hash11(floor(uTime * 16.0)) - 0.5) * 0.00055;
    float weaveY = (hash11(floor(uTime * 16.0) + 19.7) - 0.5) * 0.00045;
    vec2 sampleUv = clamp(distUv + vec2(weaveX, weaveY), 0.001, 0.999);

    vec4 col = texture2D(inputBuffer, sampleUv);

    // Strict monochrome luminance conversion (no color cast)
    float luma = dot(col.rgb, vec3(0.2126, 0.7152, 0.0722));

    // Filmic black-and-white S-curve preserving deep shadows & atmospheric fog highlights
    float toe = smoothstep(0.0, 1.0, luma);
    luma = mix(luma, toe * toe * (3.0 - 2.0 * toe), 0.34);
    luma = pow(max(luma, 0.0), 0.96);

    // Subtle film flicker
    float flicker = 1.0 + (hash11(floor(uTime * 24.0) * 1.37) - 0.5) * uFlicker;
    luma *= flicker;

    // Fine animated 35mm grain (stronger in midtones/shadows)
    float grainNoise = hash12(uv * vec2(1280.0, 720.0) + vec2(uTime * 113.0, uTime * 71.0)) - 0.5;
    float grainWeight = mix(1.25, 0.45, smoothstep(0.15, 0.9, luma));
    luma += grainNoise * uGrain * grainWeight;

    // Occasional very faint vertical film scratch
    float scratchFrame = floor(uTime * 8.0);
    float scratchActive = step(0.94, hash11(scratchFrame * 7.13));
    float scratchX = hash11(scratchFrame * 3.71);
    float scratchLine = exp(-abs(uv.x - scratchX) * 900.0) * scratchActive * uScratch;
    luma += scratchLine * (0.4 + 0.6 * hash11(uv.y * 12.0 + scratchFrame));

    // Rare micro dust speck
    vec2 dustCell = floor(uv * vec2(48.0, 28.0));
    float dustChance = hash12(dustCell + floor(uTime * 12.0) * 3.1);
    if (dustChance > 0.9988) {
      vec2 cellUv = fract(uv * vec2(48.0, 28.0)) - 0.5;
      float d = length(cellUv);
      luma *= mix(0.68, 1.0, smoothstep(0.06, 0.16, d));
    }

    // Gentle optical vignette
    float vig = smoothstep(0.98, 0.28, length(centered * vec2(1.12, 1.0)));
    luma *= mix(1.0 - uVignette, 1.0, vig);

    // Clamp cleanly to prevent harsh clipping
    luma = clamp(luma, 0.0, 0.96);

    outputColor = vec4(vec3(luma), inputColor.a);
  }
`;

class MonochromeFilmEffectImpl extends Effect {
  constructor({
    grain = 0.055,
    vignette = 0.36,
    flicker = 0.022,
    distortion = 0.04,
    scratch = 0.07,
  } = {}) {
    super('MonochromeFilmEffect', fragmentShader, {
      uniforms: new Map<string, Uniform<number>>([
        ['uTime', new Uniform(0)],
        ['uGrain', new Uniform(grain)],
        ['uVignette', new Uniform(vignette)],
        ['uFlicker', new Uniform(flicker)],
        ['uDistortion', new Uniform(distortion)],
        ['uScratch', new Uniform(scratch)],
      ]),
    });
  }

  override update(_renderer: unknown, _inputBuffer: unknown, deltaTime = 0.016): void {
    const t = this.uniforms.get('uTime');
    if (t) {
      t.value = (t.value + deltaTime) % 1000;
    }
  }
}

export interface MonochromeFilmProps {
  grain?: number;
  vignette?: number;
  flicker?: number;
  distortion?: number;
  scratch?: number;
}

export const MonochromeFilmEffect = forwardRef<MonochromeFilmEffectImpl, MonochromeFilmProps>(
  function MonochromeFilmEffect(props, ref) {
    const effect = useMemo(
      () => new MonochromeFilmEffectImpl(props),
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [props.grain, props.vignette, props.flicker, props.distortion, props.scratch]
    );
    return <primitive ref={ref} object={effect} dispose={null} />;
  }
);
