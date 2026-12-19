import { useEffect, useRef, useState } from 'react';
import type { QualityLevel, UniverseDefinition } from '../engine/types';
import './tv.css';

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
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [broadcastIndex, setBroadcastIndex] = useState(0);
  const [dialAngle, setDialAngle] = useState(-35);

  const activeBroadcast = selected.broadcasts[broadcastIndex % selected.broadcasts.length];

  // Cycle broadcast entries slowly like a live analog transmission feed
  useEffect(() => {
    setBroadcastIndex(0);
    const id = window.setInterval(() => {
      setBroadcastIndex((prev) => (prev + 1) % selected.broadcasts.length);
    }, 6800);
    return () => window.clearInterval(id);
  }, [selected]);

  // Render live monochrome CRT preview: turbulent horizon + lighthouse silhouette + rotating beam + analog grain
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let t = 0;

    const w = canvas.width;
    const h = canvas.height;

    const draw = () => {
      t += 0.016;

      if (selected.previewRenderer) {
        selected.previewRenderer(ctx, w, h, t);
        raf = window.requestAnimationFrame(draw);
        return;
      }

      // Legacy monochrome fallback for CH 01 (preserved untouched)
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
      sky.addColorStop(0, '#181818');
      sky.addColorStop(0.55, '#4c4c4c');
      sky.addColorStop(1, '#8c8c8c');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Slow drifting cloud bands
      for (let i = 0; i < 6; i++) {
        const cx = ((t * (10 + i * 3) + i * 95) % (w + 180)) - 90;
        const cy = 22 + i * 24;
        const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, 110);
        grad.addColorStop(0, 'rgba(22,22,22,0.28)');
        grad.addColorStop(1, 'rgba(22,22,22,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, cy - 40, w, 80);
      }

      // Sweeping lighthouse beam
      const lx = w * 0.54;
      const ly = h * 0.29;
      const sweep = Math.sin(t * 0.65);
      const beamAlpha = 0.24 * Math.abs(sweep) + 0.05;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      const dir = sweep >= 0 ? 1 : -1;
      ctx.lineTo(dir * w * 0.68, -28 + Math.cos(t * 0.9) * 10);
      ctx.lineTo(dir * w * 0.68, 42 + Math.cos(t * 0.9) * 10);
      ctx.closePath();
      const bGrad = ctx.createLinearGradient(0, 0, dir * w * 0.6, 0);
      bGrad.addColorStop(0, `rgba(245,245,245,${beamAlpha})`);
      bGrad.addColorStop(1, 'rgba(245,245,245,0)');
      ctx.fillStyle = bGrad;
      ctx.fill();
      ctx.restore();

      // Distant headland silhouette
      ctx.fillStyle = '#1d1d1d';
      ctx.beginPath();
      ctx.moveTo(0, h * 0.68);
      ctx.lineTo(w * 0.16, h * 0.64);
      ctx.lineTo(w * 0.34, h * 0.58);
      ctx.lineTo(w * 0.45, h * 0.51);
      ctx.lineTo(w * 0.64, h * 0.52);
      ctx.lineTo(w * 0.78, h * 0.61);
      ctx.lineTo(w, h * 0.65);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();

      // Keeper's cottage silhouette
      ctx.fillStyle = '#141414';
      ctx.fillRect(lx - 34, h * 0.47, 24, 16);
      ctx.beginPath();
      ctx.moveTo(lx - 36, h * 0.47);
      ctx.lineTo(lx - 22, h * 0.44);
      ctx.lineTo(lx - 8, h * 0.47);
      ctx.closePath();
      ctx.fill();

      // Lighthouse tower silhouette
      ctx.fillStyle = '#252525';
      ctx.beginPath();
      ctx.moveTo(lx - 11, h * 0.52);
      ctx.lineTo(lx - 7, ly + 8);
      ctx.lineTo(lx + 7, ly + 8);
      ctx.lineTo(lx + 11, h * 0.52);
      ctx.closePath();
      ctx.fill();

      // Lantern room glow
      ctx.fillStyle = '#ededed';
      ctx.beginPath();
      ctx.arc(lx, ly + 2, 4.2, 0, Math.PI * 2);
      ctx.fill();

      // Turbulent sea bands
      for (let row = 0; row < 12; row++) {
        const yBase = h * 0.62 + row * 12;
        const shade = 20 + row * 2;
        ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 24) {
          const wy =
            yBase +
            Math.sin(x * 0.03 + t * (1.2 + row * 0.14) + row) * (2.5 + row * 0.45) +
            Math.cos(x * 0.07 - t * 1.8) * 1.8;
          ctx.lineTo(x, wy);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      }

      // Subtle analog tracking bar
      const barY = (t * 48) % (h + 60) - 30;
      const barGrad = ctx.createLinearGradient(0, barY - 16, 0, barY + 16);
      barGrad.addColorStop(0, 'rgba(255,255,255,0)');
      barGrad.addColorStop(0.5, 'rgba(255,255,255,0.06)');
      barGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = barGrad;
      ctx.fillRect(0, barY - 16, w, 32);

      // Sparse static snow specks
      ctx.fillStyle = 'rgba(235,235,235,0.16)';
      for (let i = 0; i < 95; i++) {
        const sx = Math.random() * w;
        const sy = Math.random() * h;
        ctx.fillRect(sx, sy, 2, 1.5);
      }

      raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, [selected]);

  const handleDialClick = () => {
    setDialAngle((a) => a + 36);
    setBroadcastIndex((prev) => (prev + 1) % selected.broadcasts.length);
  };

  return (
    <div className="tv-shell">
      <div className="tv-chassis">
        {/* CRT Tube */}
        <div className="tv-screen-bezel">
          <div className="tv-screen">
            <canvas ref={canvasRef} width={520} height={390} className="tv-canvas" />
            <div className="tv-scanlines" />
            <div className="tv-glass-glare" />

            <div className="tv-osd-top">
              <span>CH {selected.channel} · {selected.frequency}</span>
              <span>{selected.status}</span>
            </div>

            <div className="tv-osd-bottom">
              <div className="tv-osd-title">{selected.title}</div>
              <div className="tv-osd-subtitle">
                {selected.subtitle.toUpperCase()} · {selected.yearHint}
              </div>
            </div>
          </div>
        </div>

        {/* Physical Analog Control Panel */}
        <div className="tv-panel">
          <div>
            <div className="tv-brand">
              <div className="tv-brand-mark">PEARL</div>
              <div className="tv-brand-sub">STARDUST · MODEL 04-CRT</div>
            </div>

            <div className="tv-dial-section">
              <button
                type="button"
                className="tv-dial"
                style={{ transform: `rotate(${dialAngle}deg)` }}
                onClick={handleDialClick}
                aria-label="Cycle broadcast feed"
                title="Rotate tuner dial to cycle broadcast feed"
              />
              <div className="tv-dial-label">TUNER · FEED {broadcastIndex + 1}/{selected.broadcasts.length}</div>

              <div className="tv-channel-list">
                {universes.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    className={`tv-channel-btn ${u.id === selected.id ? 'active' : ''}`}
                    onClick={() => onSelect(u.id)}
                  >
                    <span>CH {u.channel} · {u.title}</span>
                    <span>LIVE</span>
                  </button>
                ))}
                {universes.length < 3 && (
                  <button type="button" className="tv-channel-btn offline" disabled>
                    <span>CH 03 · UNLOCKED</span>
                    <span>NO SIG</span>
                  </button>
                )}
              </div>
            </div>

            <div className="tv-broadcast-box">
              <div className="tv-broadcast-meta">
                <span>{activeBroadcast.code} · {activeBroadcast.category}</span>
                <span>{activeBroadcast.timestamp}</span>
              </div>
              <div className="tv-broadcast-headline">{activeBroadcast.headline}</div>
              <div>{activeBroadcast.body}</div>
            </div>
          </div>

          <div className="tv-controls">
            <button type="button" className="tv-enter-btn" onClick={onEnter}>
              ENTER UNIVERSE
            </button>

            <div style={{ display: 'flex', gap: '0.45rem' }}>
              <button
                type="button"
                className="tv-channel-btn"
                style={{ justifyContent: 'center' }}
                onClick={onCycleQuality}
              >
                Q: {quality.toUpperCase()}
              </button>
              <button
                type="button"
                className="tv-channel-btn"
                style={{ justifyContent: 'center' }}
                onClick={onToggleMute}
              >
                {muted ? 'AUDIO OFF' : 'AUDIO ON'}
              </button>
            </div>

            <div className="tv-speaker-grille" aria-hidden="true">
              {Array.from({ length: 24 }).map((_, i) => (
                <div key={i} className="tv-speaker-slot" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
