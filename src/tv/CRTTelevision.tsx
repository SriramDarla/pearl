import { Component, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import type { QualityLevel, UniverseDefinition } from '../engine/types';
import './tv.css';

interface PreviewBoundaryState {
  hasError: boolean;
}

class PreviewErrorBoundary extends Component<{ children: ReactNode }, PreviewBoundaryState> {
  state: PreviewBoundaryState = { hasError: false };

  static getDerivedStateFromError(): PreviewBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <div className="crt-carrier-loading">SIGNAL LOST — UNABLE TO LOCK PREVIEW</div>;
    }
    return this.props.children;
  }
}

interface CRTTelevisionProps {
  universes: UniverseDefinition[];
  selected: UniverseDefinition;
  quality: QualityLevel;
  muted: boolean;
  onSelect: (id: string) => void;
  onEnter: () => void;
  onCycleQuality: () => void;
  onToggleMute: () => void;
}

const noop = () => {};

/**
 * Full-screen vintage black-and-white CRT television interface.
 * Renders the ACTUAL selected 3D universe scene inside a single lightweight
 * Canvas (quality="low", muted, paused, introLockActive) so only one world
 * ever runs at a time.
 */
export function CRTTelevision({
  universes,
  selected,
  quality,
  muted,
  onSelect,
  onEnter,
  onCycleQuality,
  onToggleMute,
}: CRTTelevisionProps) {
  const staticCanvasRef = useRef<HTMLCanvasElement>(null);
  const [poweredOn, setPoweredOn] = useState(true);
  const [tuning, setTuning] = useState(false);
  const [broadcastIndex, setBroadcastIndex] = useState(0);
  const tuneTimerRef = useRef<number | null>(null);

  const selectedIndex = Math.max(
    0,
    universes.findIndex((u) => u.id === selected.id)
  );
  const activeBroadcast = selected.broadcasts[broadcastIndex % selected.broadcasts.length];
  const PreviewScene = selected.SceneComponent;

  // Cycle broadcast entries slowly like a live analog dispatch feed
  useEffect(() => {
    setBroadcastIndex(0);
    if (!poweredOn) return;
    const id = window.setInterval(() => {
      setBroadcastIndex((prev) => (prev + 1) % selected.broadcasts.length);
    }, 6800);
    return () => window.clearInterval(id);
  }, [poweredOn, selected]);

  // Brief CRT tuning static burst when switching channels
  const triggerChannelTune = useCallback(
    (id: string) => {
      if (!poweredOn || id === selected.id) return;
      if (tuneTimerRef.current !== null) window.clearTimeout(tuneTimerRef.current);
      setTuning(true);
      onSelect(id);
      tuneTimerRef.current = window.setTimeout(() => {
        setTuning(false);
        tuneTimerRef.current = null;
      }, 520);
    },
    [onSelect, poweredOn, selected.id]
  );

  const handleChannelStep = useCallback(
    (delta: number) => {
      if (!poweredOn || universes.length <= 1) return;
      const nextIdx = (selectedIndex + delta + universes.length) % universes.length;
      triggerChannelTune(universes[nextIdx].id);
    },
    [poweredOn, selectedIndex, triggerChannelTune, universes]
  );

  useEffect(() => {
    return () => {
      if (tuneTimerRef.current !== null) window.clearTimeout(tuneTimerRef.current);
    };
  }, []);

  // Draw crisp horizontal-interference static while tuning between channels
  useEffect(() => {
    if (!tuning || !poweredOn) return;
    const canvas = staticCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let raf = 0;
    const w = canvas.width;
    const h = canvas.height;
    const img = ctx.createImageData(w, h);

    const drawNoise = () => {
      const data = img.data;
      for (let i = 0; i < data.length; i += 4) {
        const v = Math.random() > 0.45 ? 185 + Math.floor(Math.random() * 70) : Math.floor(Math.random() * 70);
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
        data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);

      // Subtle horizontal analog sync tear bar
      const ty = Math.floor(Math.random() * h);
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ctx.fillRect(0, ty, w, 2 + Math.random() * 6);

      raf = window.requestAnimationFrame(drawNoise);
    };

    raf = window.requestAnimationFrame(drawNoise);
    return () => window.cancelAnimationFrame(raf);
  }, [poweredOn, tuning]);

  // Keyboard shortcuts directly inside the CRT interface
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!poweredOn) {
        if (e.code === 'Space' || e.code === 'Enter') setPoweredOn(true);
        return;
      }
      if (e.code === 'ArrowUp' || e.code === 'ArrowRight') {
        handleChannelStep(1);
      } else if (e.code === 'ArrowDown' || e.code === 'ArrowLeft') {
        handleChannelStep(-1);
      } else if (e.code === 'Enter') {
        onEnter();
      } else if (e.key >= '1' && e.key <= String(universes.length)) {
        const idx = Number(e.key) - 1;
        triggerChannelTune(universes[idx].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleChannelStep, onEnter, poweredOn, triggerChannelTune, universes]);

  return (
    <div className="crt-viewport">
      {/* Shared SVG quadratic Bézier clip-path defining true outward-bowed convex CRT edges */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <clipPath id="crt-convex-mask" clipPathUnits="objectBoundingBox">
            <path d="M 0.032,0.038 Q 0.5,-0.012 0.968,0.038 Q 1.01,0.5 0.968,0.962 Q 0.5,1.012 0.032,0.962 Q -0.01,0.5 0.032,0.038 Z" />
          </clipPath>
        </defs>
      </svg>

      <div className="crt-bezel">
        <div className="crt-tube">
          {/* === ACTUAL LIVE 3D WORLD PREVIEW (ONLY ACTIVE CHANNEL MOUNTED) === */}
          {poweredOn ? (
            <div className="crt-live-preview" aria-label={`Live preview of ${selected.title}`}>
              <PreviewErrorBoundary key={selected.id}>
                <Suspense fallback={<div className="crt-carrier-loading">LOCKING SIGNAL...</div>}>
                  <Canvas
                    shadows="percentage"
                    dpr={[1, 1.25]}
                    camera={{ fov: 50, near: 0.15, far: 420, position: selected.spawn.position }}
                    gl={{
                      antialias: true,
                      toneMapping: THREE.ACESFilmicToneMapping,
                      toneMappingExposure: 1.0,
                      powerPreference: 'high-performance',
                    }}
                  >
                    <PreviewScene
                      quality="low"
                      audioEnabled={false}
                      muted={true}
                      paused={true}
                      introLockActive={true}
                      initialPose={selected.spawn}
                      onInspectChange={noop}
                      onOpenNote={noop}
                      onDiscovered={noop}
                      onSavePose={noop}
                      onPointerLockChange={noop}
                    />
                  </Canvas>
                </Suspense>
              </PreviewErrorBoundary>
            </div>
          ) : (
            <div className="crt-off-screen">
              <div className="crt-off-line" />
              <button
                type="button"
                className="crt-key power-off-btn"
                onClick={() => setPoweredOn(true)}
              >
                [ PWR ON ]
              </button>
              <div className="crt-standby-hint">PEARL · STANDBY</div>
            </div>
          )}

          {/* === BRIEF CHANNEL-TUNING STATIC BURST === */}
          {poweredOn && tuning && (
            <canvas
              ref={staticCanvasRef}
              width={320}
              height={180}
              className="crt-tune-static"
              aria-hidden="true"
            />
          )}

          {/* === CRT OPTICAL LAYERS (ALWAYS FRAMING THE GLASS) === */}
          <div className="crt-scanlines" />
          <div className="crt-phosphor" />
          <div className="crt-glass" />
          {poweredOn && <div className="crt-roll-bar" />}

          {/* === INTEGRATED MONOCHROME ON-SCREEN DISPLAY === */}
          {poweredOn && (
            <div className="crt-osd-layer">
              {/* Top OSD Row */}
              <div className="crt-osd-row">
                <div className="crt-osd-readout">
                  <div className={`crt-osd-ch-badge ${tuning ? 'tuning' : ''}`}>
                    CH {selected.channel}
                  </div>
                  <div className="crt-osd-meta">
                    {selected.frequency} · {tuning ? 'TUNING...' : selected.status}
                  </div>
                </div>

                <div className="crt-osd-controls">
                  <button
                    type="button"
                    className="crt-key"
                    onClick={onCycleQuality}
                    title="Cycle rendering quality"
                  >
                    Q:{quality.toUpperCase()}
                  </button>
                  <button
                    type="button"
                    className="crt-key"
                    onClick={onToggleMute}
                    title="Toggle world audio"
                  >
                    {muted ? 'MUTE' : 'SND'}
                  </button>
                  <button
                    type="button"
                    className="crt-key"
                    onClick={() => setPoweredOn(false)}
                    aria-label="Power off television"
                  >
                    PWR
                  </button>
                </div>
              </div>

              {/* Bottom OSD Row */}
              <div className="crt-osd-row-bottom">
                <div className="crt-osd-readout">
                  <div className="crt-osd-title">{selected.title}</div>
                  <div className="crt-osd-meta">
                    {selected.subtitle.toUpperCase()}
                    {selected.yearHint ? ` · ${selected.yearHint}` : ''}
                  </div>
                  <div className="crt-osd-dispatch">
                    {activeBroadcast.code} — {activeBroadcast.headline}
                  </div>
                </div>

                <div className="crt-osd-controls" role="navigation" aria-label="Channel tuning">
                  <button
                    type="button"
                    className="crt-key"
                    onClick={() => handleChannelStep(-1)}
                    aria-label="Previous channel"
                  >
                    CH-
                  </button>
                  {universes.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      className={`crt-key ${u.id === selected.id ? 'active' : ''}`}
                      onClick={() => triggerChannelTune(u.id)}
                      aria-current={u.id === selected.id ? 'true' : undefined}
                      title={u.title}
                    >
                      {u.channel}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="crt-key"
                    onClick={() => handleChannelStep(1)}
                    aria-label="Next channel"
                  >
                    CH+
                  </button>
                  <button
                    type="button"
                    className="crt-key enter"
                    onClick={onEnter}
                  >
                    ENTER
                  </button>
                </div>
              </div>
            </div>
          )}
          {/* === CONVEX GLASS RIM HIGHLIGHT & INNER BEVEL CONTOUR === */}
          <svg
            className="crt-curve-rim"
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M 32,38 Q 500,-12 968,38 Q 1010,500 968,962 Q 500,1012 32,962 Q -10,500 32,38 Z"
              fill="none"
              stroke="rgba(0,0,0,0.92)"
              strokeWidth="16"
            />
            <path
              d="M 36,42 Q 500,-6 964,42 Q 1004,500 964,958 Q 500,1006 36,958 Q -4,500 36,42 Z"
              fill="none"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="2.5"
            />
          </svg>
        </div>
      </div>

      {/* === MANUFACTURED AGED BEIGE LOWER CHIN === */}
      <div className="crt-chin">
        <div className="crt-badge">
          <span className="crt-badge-name">PEARL</span>
          <span className="crt-badge-model">MODEL 04</span>
        </div>

        <div className="crt-grille" aria-hidden="true">
          {Array.from({ length: 14 }).map((_, i) => (
            <div key={i} className="crt-grille-slot" />
          ))}
        </div>

        <div className="crt-hw-controls">
          <span className={`crt-led ${poweredOn ? 'on' : ''}`} aria-hidden="true" />
          <button
            type="button"
            className="crt-hw-knob"
            onClick={() => handleChannelStep(1)}
            aria-label="Step channel dial"
            title="Turn dial to next channel"
          />
          <button
            type="button"
            className="crt-hw-power"
            onClick={() => setPoweredOn((p) => !p)}
          >
            {poweredOn ? 'POWER' : 'STANDBY'}
          </button>
        </div>
      </div>
    </div>
  );
}
