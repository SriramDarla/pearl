import { BaseAudioGraph } from '../../../world-engine/systems';

/**
 * Independent subterranean sci-fi audio synthesizer built on top of the
 * reusable, creatively neutral `BaseAudioGraph` from `world-engine/systems`.
 * Zero coastal wind, surf, foghorn, or thunder.
 */
export class SubterraAudio {
  private graph = new BaseAudioGraph(0.5);
  private chimeTimer: number | null = null;
  private started = false;
  private disposed = false;

  public start(): void {
    if (this.disposed) return;
    const ctx = this.graph.init();
    if (!ctx || !this.graph.masterGain || this.started) return;

    // Gentle deep geothermal turbine / HVAC ambient hum
    const hum1 = ctx.createOscillator();
    hum1.type = 'sine';
    hum1.frequency.value = 54;

    const hum2 = ctx.createOscillator();
    hum2.type = 'triangle';
    hum2.frequency.value = 108.5;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 140;

    const gain = ctx.createGain();
    gain.gain.value = 0.14;

    hum1.connect(filter);
    hum2.connect(filter);
    filter.connect(gain);
    gain.connect(this.graph.masterGain);

    hum1.start();
    hum2.start();

    this.started = true;
    this.scheduleChime();
  }

  public setMuted(muted: boolean): void {
    this.graph.setMuted(muted);
  }

  public playTileStep(): void {
    const ctx = this.graph.ctx;
    const master = this.graph.masterGain;
    if (!ctx || !master || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190 + Math.random() * 55, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.065);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.08, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public triggerChime(): void {
    const ctx = this.graph.ctx;
    const master = this.graph.masterGain;
    if (!ctx || !master || ctx.state !== 'running') return;
    const now = ctx.currentTime;

    const notes = [440, 554.37, 659.25, 880];
    const freq = notes[Math.floor(Math.random() * notes.length)];

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 1.9);
  }

  private scheduleChime(): void {
    if (this.disposed) return;
    const delay = (6 + Math.random() * 9) * 1000;
    this.chimeTimer = window.setTimeout(() => {
      if (!this.disposed) {
        this.triggerChime();
        this.scheduleChime();
      }
    }, delay);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.chimeTimer !== null) window.clearTimeout(this.chimeTimer);
    this.graph.dispose();
    this.started = false;
  }
}
