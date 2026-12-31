import React, { useEffect, useRef } from 'react';

export type WaveformMode = 'voice' | 'ticker' | 'muted';

interface AudioWaveformVisualizerProps {
  isPlaying: boolean;
  mode: WaveformMode;
  rate?: number;
  pulseRef?: React.RefObject<number>;
  className?: string;
  barCount?: number;
}

export default function AudioWaveformVisualizer({
  isPlaying,
  mode,
  rate = 1,
  pulseRef,
  className = '',
  barCount = 32,
}: AudioWaveformVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heightsRef = useRef<number[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (heightsRef.current.length !== barCount) {
      heightsRef.current = Array.from({ length: barCount }, () => 0.14);
    }

    let rafId = 0;
    let width = 0;
    let height = 0;
    let lastTime = performance.now();
    let phase = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(120, Math.floor(rect.width));
      height = Math.max(24, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);

    const drawRoundedBar = (x: number, y: number, w: number, h: number, r: number) => {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
      ctx.fill();
    };

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const speedFactor = Math.max(0.75, Math.min(1.5, rate));
      if (isPlaying && !prefersReducedMotion) {
        phase += dt * (mode === 'voice' ? 4.4 : 2.5) * speedFactor;
      }

      // Word-boundary pulse boost (decays cleanly over ~360ms)
      let pulseBoost = 0;
      if (isPlaying && pulseRef?.current) {
        const elapsed = performance.now() - pulseRef.current;
        if (elapsed >= 0 && elapsed < 380) {
          pulseBoost = Math.pow(1 - elapsed / 380, 1.8) * 0.42;
        }
      }

      ctx.clearRect(0, 0, width, height);

      // Subtle center baseline rail
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(0, height / 2 - 0.5, width, 1);

      const gap = width < 260 ? 2.5 : 3;
      const barW = Math.max(2, (width - gap * (barCount - 1)) / barCount);
      const center = (barCount - 1) / 2;

      for (let i = 0; i < barCount; i++) {
        const distFromCenter = Math.abs(i - center) / Math.max(1, center);
        const envelope = Math.max(0.22, 1 - Math.pow(distFromCenter, 1.55) * 0.78);

        let target = 0.14;
        if (isPlaying) {
          if (prefersReducedMotion) {
            target = (0.28 + 0.35 * Math.abs(Math.sin(i * 0.7 + 0.4))) * envelope;
          } else if (mode === 'voice') {
            const w1 = Math.sin(phase * 1.35 + i * 0.48) * 0.5 + 0.5;
            const w2 = Math.sin(phase * 2.65 - i * 0.78) * 0.5 + 0.5;
            const w3 = Math.cos(phase * 0.85 + i * 1.15) * 0.5 + 0.5;
            const energy = w1 * 0.48 + w2 * 0.34 + w3 * 0.18;
            target = Math.min(0.98, (0.18 + energy * 0.68 + pulseBoost) * envelope);
          } else if (mode === 'ticker') {
            const gentle = Math.sin(phase * 1.1 + i * 0.42) * 0.5 + 0.5;
            const ripple = Math.cos(phase * 0.7 - i * 0.25) * 0.5 + 0.5;
            target = (0.16 + (gentle * 0.6 + ripple * 0.4) * 0.42) * envelope;
          } else {
            target = 0.12 + 0.05 * envelope;
          }
        } else {
          target = 0.1 + 0.06 * envelope;
        }

        const current = heightsRef.current[i];
        const smoothing = target > current ? 0.32 : 0.16;
        const nextVal = current + (target - current) * (prefersReducedMotion ? 1 : smoothing);
        heightsRef.current[i] = nextVal;

        const barH = Math.max(3, nextVal * (height - 4));
        const x = i * (barW + gap);
        const y = (height - barH) / 2;

        if (!isPlaying || mode === 'muted') {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.32)';
        } else if (mode === 'ticker') {
          const grad = ctx.createLinearGradient(0, y, 0, y + barH);
          grad.addColorStop(0, '#34D399');
          grad.addColorStop(0.5, '#10B981');
          grad.addColorStop(1, '#047857');
          ctx.fillStyle = grad;
        } else if (nextVal > 0.76) {
          const grad = ctx.createLinearGradient(0, y, 0, y + barH);
          grad.addColorStop(0, '#F42A41');
          grad.addColorStop(0.35, '#FACC15');
          grad.addColorStop(1, '#10B981');
          ctx.fillStyle = grad;
        } else if (nextVal > 0.48) {
          const grad = ctx.createLinearGradient(0, y, 0, y + barH);
          grad.addColorStop(0, '#FACC15');
          grad.addColorStop(0.55, '#34D399');
          grad.addColorStop(1, '#059669');
          ctx.fillStyle = grad;
        } else {
          const grad = ctx.createLinearGradient(0, y, 0, y + barH);
          grad.addColorStop(0, '#6EE7B7');
          grad.addColorStop(1, '#059669');
          ctx.fillStyle = grad;
        }

        drawRoundedBar(x, y, barW, barH, barW / 2);
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [isPlaying, mode, rate, pulseRef, barCount]);

  return (
    <div
      aria-hidden="true"
      className={`relative w-full h-9 rounded-xl bg-black/35 border border-white/10 px-2.5 flex items-center overflow-hidden ${className}`}
    >
      <canvas ref={canvasRef} className="w-full h-7 block" />
    </div>
  );
}
