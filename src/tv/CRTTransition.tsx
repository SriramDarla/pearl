import { useEffect, useRef } from 'react';
import './tv.css';

interface CRTTransitionProps {
  active: boolean;
  onMidpoint?: () => void;
  onComplete?: () => void;
}

/**
 * Brief vintage CRT signal-distortion transition.
 * Switches scene at the midpoint peak of static/collapse and fades out cleanly.
 */
export function CRTTransition({ active, onMidpoint, onComplete }: CRTTransitionProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;

    const midTimer = window.setTimeout(() => {
      onMidpoint?.();
    }, 820);

    const endTimer = window.setTimeout(() => {
      onComplete?.();
    }, 1900);

    let raf = 0;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');

    if (canvas && ctx) {
      const renderStatic = () => {
        const w = canvas.width;
        const h = canvas.height;
        const img = ctx.createImageData(w, h);
        const data = img.data;
        for (let i = 0; i < data.length; i += 4) {
          const v = Math.random() > 0.48 ? Math.floor(175 + Math.random() * 80) : Math.floor(Math.random() * 60);
          data[i] = v;
          data[i + 1] = v;
          data[i + 2] = v;
          data[i + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
        // Horizontal tear bar
        if (Math.random() > 0.45) {
          const ty = Math.floor(Math.random() * h);
          ctx.fillStyle = 'rgba(240,240,240,0.4)';
          ctx.fillRect(0, ty, w, 2 + Math.random() * 8);
        }
        raf = window.requestAnimationFrame(renderStatic);
      };
      raf = window.requestAnimationFrame(renderStatic);
    }

    return () => {
      window.clearTimeout(midTimer);
      window.clearTimeout(endTimer);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [active, onComplete, onMidpoint]);

  if (!active) return null;

  return (
    <div className="crt-transition-overlay" aria-hidden="true">
      <canvas ref={canvasRef} width={320} height={180} className="crt-transition-canvas" />
      <div className="crt-transition-line" />
    </div>
  );
}
