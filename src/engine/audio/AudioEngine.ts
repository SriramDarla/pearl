/**
 * Procedural Web Audio synthesizer for ambient coastal soundscapes.
 * Requires no external copyrighted audio assets and adapts dynamically
 * to player position (shore proximity, lighthouse proximity, footsteps).
 */

export interface AudioEnvironmentConfig {
  masterVolume: number;
  windBase: number;
  surfBase: number;
  foghornIntervalSec: [number, number];
  creakIntervalSec: [number, number];
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private surfFilter: BiquadFilterNode | null = null;
  private surfGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private started = false;
  private muted = false;
  private config: AudioEnvironmentConfig;
  private foghornTimer: number | null = null;
  private creakTimer: number | null = null;
  private disposed = false;

  constructor(config: AudioEnvironmentConfig) {
    this.config = config;
  }

  public start(): void {
    if (this.disposed) return;
    if (this.started && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = this.muted ? 0 : this.config.masterVolume;
    master.connect(ctx.destination);
    this.masterGain = master;

    // Create 4-second looping pink-ish noise buffer
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 4;
    const buffer = ctx.createBuffer(2, length, sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    }
    this.noiseBuffer = buffer;

    // --- Coastal Wind ---
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = buffer;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 1.6;

    const windGain = ctx.createGain();
    windGain.gain.value = this.config.windBase;

    // Slow wind gust modulation
    const windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.value = 0.09;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 190;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);
    windLfo.start();

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(master);
    windSrc.start();

    this.windFilter = windFilter;
    this.windGain = windGain;

    // --- Ocean Surf ---
    const surfSrc = ctx.createBufferSource();
    surfSrc.buffer = buffer;
    surfSrc.loop = true;

    const surfFilter = ctx.createBiquadFilter();
    surfFilter.type = 'lowpass';
    surfFilter.frequency.value = 260;

    const surfGain = ctx.createGain();
    surfGain.gain.value = this.config.surfBase;

    const surfLfo = ctx.createOscillator();
    surfLfo.type = 'sine';
    surfLfo.frequency.value = 0.13;
    const surfLfoGain = ctx.createGain();
    surfLfoGain.gain.value = 0.16;
    surfLfo.connect(surfLfoGain);
    surfLfoGain.connect(surfGain.gain);
    surfLfo.start();

    surfSrc.connect(surfFilter);
    surfFilter.connect(surfGain);
    surfGain.connect(master);
    surfSrc.start();

    this.surfFilter = surfFilter;
    this.surfGain = surfGain;

    this.started = true;
    this.scheduleFoghorn();
    this.scheduleCreak();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : this.config.masterVolume,
        this.ctx.currentTime,
        0.15
      );
    }
  }

  /**
   * Modulate wind/surf mix based on player elevation and shore proximity.
   * shoreProximity: 0 (high inland) to 1 (water's edge)
   * elevationFactor: 0 (low) to 1 (exposed cliff/ridge)
   */
  public updateMix(shoreProximity: number, elevationFactor: number): void {
    if (!this.ctx || !this.windGain || !this.surfGain || !this.windFilter || !this.surfFilter) return;
    const now = this.ctx.currentTime;
    const targetSurf = this.config.surfBase * (0.45 + shoreProximity * 1.15);
    const targetWind = this.config.windBase * (0.65 + elevationFactor * 0.75);
    this.surfGain.gain.setTargetAtTime(targetSurf, now, 0.35);
    this.surfFilter.frequency.setTargetAtTime(190 + shoreProximity * 280, now, 0.35);
    this.windGain.gain.setTargetAtTime(targetWind, now, 0.35);
    this.windFilter.frequency.setTargetAtTime(260 + elevationFactor * 260, now, 0.35);
  }

  public playFootstep(isWetRock: boolean): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = isWetRock ? 520 + Math.random() * 240 : 1250 + Math.random() * 480;
    filter.Q.value = isWetRock ? 2.2 : 1.1;

    const gain = this.ctx.createGain();
    const peak = isWetRock ? 0.16 : 0.13;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11 + Math.random() * 0.04);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    src.start(now, Math.random() * 2.5, 0.18);
  }

  public triggerFoghorn(distanceAttenuation = 0.55): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Two slightly detuned low sawtooth/triangle voices through a warm lowpass filter
    const f0 = 64;
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(f0, now);
    osc1.frequency.exponentialRampToValueAtTime(f0 * 0.94, now + 4.4);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(f0 * 1.498, now); // dark fifth harmonic
    osc2.frequency.exponentialRampToValueAtTime(f0 * 1.42, now + 4.4);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(160, now);
    filter.frequency.linearRampToValueAtTime(240, now + 1.0);
    filter.frequency.exponentialRampToValueAtTime(105, now + 4.6);

    const gain = this.ctx.createGain();
    const amp = 0.14 * Math.max(0.25, Math.min(1, distanceAttenuation));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(amp, now + 0.75);
    gain.gain.setValueAtTime(amp * 0.92, now + 2.6);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 5.2);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 5.4);
    osc2.stop(now + 5.4);
  }

  public triggerThunder(intensity = 0.6): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(180, now);
    filter.frequency.exponentialRampToValueAtTime(55, now + 4.8);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.32 * intensity, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.08 * intensity, now + 1.8);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 5.0);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    src.start(now, Math.random(), 5.2);
  }

  public triggerCreak(): void {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    const base = 95 + Math.random() * 65;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.72, now + 0.7);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 320 + Math.random() * 140;
    filter.Q.value = 8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.9);
  }

  private scheduleFoghorn(): void {
    if (this.disposed) return;
    const [minS, maxS] = this.config.foghornIntervalSec;
    const delay = (minS + Math.random() * (maxS - minS)) * 1000;
    this.foghornTimer = window.setTimeout(() => {
      if (!this.disposed) {
        this.triggerFoghorn(0.55);
        this.scheduleFoghorn();
      }
    }, delay);
  }

  private scheduleCreak(): void {
    if (this.disposed) return;
    const [minS, maxS] = this.config.creakIntervalSec;
    const delay = (minS + Math.random() * (maxS - minS)) * 1000;
    this.creakTimer = window.setTimeout(() => {
      if (!this.disposed) {
        this.triggerCreak();
        this.scheduleCreak();
      }
    }, delay);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.foghornTimer !== null) window.clearTimeout(this.foghornTimer);
    if (this.creakTimer !== null) window.clearTimeout(this.creakTimer);
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.started = false;
  }
}
