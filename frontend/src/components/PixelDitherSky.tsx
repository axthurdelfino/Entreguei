import { useEffect, useRef } from "react";

// 4x4 Bayer ordered-dithering threshold matrix normalized to [0..1)
const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
].map((row) => row.map((v) => (v + 0.5) / 16));

// Ordered color stops matching the Entreguei night-to-aurora pixel sky
const PALETTE = [
  [10, 20, 48], // #0A1430 deep navy (seamless continuation from left panel)
  [18, 38, 92], // #12265C midnight navy
  [34, 72, 178], // #2248B2 deep royal
  [59, 110, 245], // #3B6EF5 Entreguei royal blue
  [120, 166, 255], // #78A6FF sky blue
  [208, 231, 255], // #D0E7FF pale ice
  [134, 239, 172], // #86EFAC soft mint aurora
];

const STARS = [
  { x: 6, y: 18, phase: 0.4, cross: false },
  { x: 14, y: 11, phase: 0.2, cross: true },
  { x: 28, y: 8, phase: 1.4, cross: false },
  { x: 48, y: 16, phase: 2.5, cross: true },
  { x: 10, y: 36, phase: 3.1, cross: false },
  { x: 18, y: 52, phase: 4.4, cross: false },
  { x: 12, y: 70, phase: 0.9, cross: true },
  { x: 28, y: 76, phase: 2.0, cross: false },
  { x: 46, y: 72, phase: 4.2, cross: false },
  { x: 64, y: 76, phase: 1.1, cross: true },
  { x: 74, y: 26, phase: 3.6, cross: false },
  { x: 5, y: 58, phase: 5.0, cross: false },
];

export default function PixelDitherSky() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = 84;
    const H = 84;
    canvas.width = W;
    canvas.height = H;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let rafId = 0;

    function draw(timeMs: number) {
      if (!ctx) return;
      const t = reducedMotion ? 0 : timeMs * 0.00035;
      const img = ctx.createImageData(W, H);
      const data = img.data;

      for (let y = 0; y < H; y++) {
        const ny = y / H;
        for (let x = 0; x < W; x++) {
          const nx = x / W;

          // Seamless dither starting right at the left edge so pixels frame both sides of the card
          const leftMask = Math.pow(Math.max(0, Math.min(1, nx / 0.2)), 0.75);
          const cx = 0.64 + Math.sin(t) * 0.05;
          const cy = 0.54 + Math.cos(t * 0.8) * 0.06;
          const dist = Math.hypot((nx - cx) * 0.95, (ny - cy) * 0.92);
          const radial = Math.max(0, 1 - dist * 0.96);

          // Subtle vertical aurora ribbon on the lower-right
          const aurora =
            Math.max(0, 1 - Math.hypot((nx - 0.82) * 1.15, (ny - 0.62) * 1.85)) *
            (0.85 + 0.15 * Math.sin(t * 1.4));

          let level = (radial * 0.82 + aurora * 0.36) * leftMask;
          level = Math.max(0, Math.min(0.999, level));

          const scaled = level * (PALETTE.length - 1);
          const idx = Math.floor(scaled);
          const frac = scaled - idx;
          const threshold = BAYER_4X4[y & 3][x & 3];
          const chosen =
            frac > threshold ? Math.min(idx + 1, PALETTE.length - 1) : idx;
          const [r, g, b] = PALETTE[chosen];

          const offset = (y * W + x) * 4;
          data[offset] = r;
          data[offset + 1] = g;
          data[offset + 2] = b;
          data[offset + 3] = 255;
        }
      }

      ctx.putImageData(img, 0, 0);

      // Crescent pixel moon (top-right)
      const moonX = 72;
      const moonY = 10;
      for (let dy = -6; dy <= 6; dy++) {
        for (let dx = -6; dx <= 6; dx++) {
          const inOuter = dx * dx + dy * dy <= 30;
          const inCut = (dx - 2.6) * (dx - 2.6) + (dy + 0.8) * (dy + 0.8) <= 20;
          if (inOuter && !inCut) {
            ctx.fillStyle = "#FFFFFF";
            ctx.fillRect(moonX + dx, moonY + dy, 1, 1);
          }
        }
      }
      // Subtle mint star next to crescent moon
      ctx.fillStyle = "#86EFAC";
      ctx.fillRect(moonX + 3, moonY + 2, 1, 1);

      // Twinkling pixel stars
      for (const s of STARS) {
        const pulse = reducedMotion
          ? 0.9
          : 0.45 + 0.55 * Math.sin(timeMs * 0.002 + s.phase);
        ctx.fillStyle = `rgba(255, 255, 255, ${pulse.toFixed(2)})`;
        ctx.fillRect(s.x, s.y, 1, 1);
        if (s.cross && pulse > 0.65) {
          ctx.fillStyle = `rgba(219, 234, 254, ${(pulse * 0.7).toFixed(2)})`;
          ctx.fillRect(s.x - 1, s.y, 1, 1);
          ctx.fillRect(s.x + 1, s.y, 1, 1);
          ctx.fillRect(s.x, s.y - 1, 1, 1);
          ctx.fillRect(s.x, s.y + 1, 1, 1);
        }
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(draw);
      }
    }

    draw(0);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="entreguei-sky-canvas"
      aria-hidden="true"
    />
  );
}
