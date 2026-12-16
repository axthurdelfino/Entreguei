import { useEffect, useRef } from "react";

const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const MOON_GRID = [
  "......YYYY......",
  "....YYWWWW......",
  "...YWWWW........",
  "..YWWWW.........",
  ".YWWWC..........",
  ".YWWC...........",
  "YWWWC...........",
  "YWWWC...........",
  "YWWWC...........",
  "YWWWC.......S...",
  ".YWWC......SSS..",
  ".YWWWC......S...",
  "..YWWWW.........",
  "...YWWWWWW......",
  "....YYWWWWYY....",
  "......YYYY......",
];

const MOON_PAL: Record<string, string> = {
  W: "#FFFFFF",
  Y: "#DCE6FF",
  C: "#9DB8FF",
  S: "#86EFAC",
};

const V_STOPS = [
  "#0A1430",
  "#162C6B",
  "#2E5CE6",
  "#6690FF",
  "#BDD3FF",
  "#E8F2FF",
  "#DDF5EC",
  "#8CE0C3",
  "#3B6EF5",
  "#1A3378",
  "#0A1430",
];

const SEAM_RAMP = ["#0A1430", "#0F1E4A"];

const STARS: Array<[number, number, number]> = [
  [0.2, 0.06, 1],
  [0.33, 0.09, 2],
  [0.52, 0.05, 1],
  [0.66, 0.08, 1],
  [0.72, 0.14, 2],
  [0.22, 0.87, 2],
  [0.38, 0.91, 1],
  [0.68, 0.89, 1],
  [0.83, 0.85, 2],
  [0.88, 0.92, 1],
];

const PX = 10;

export default function PixelDitherSky() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let phase = 0;
    let rafId = 0;

    function resizeCanvas() {
      if (!canvas?.parentElement) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      canvas.width = Math.max(1, Math.ceil(rect.width / PX));
      canvas.height = Math.max(1, Math.ceil(rect.height / PX));
    }

    function drawSky(t: number) {
      if (!canvas || !ctx) return;
      const cols = canvas.width;
      const rows = canvas.height;
      const isDesktop = window.innerWidth > 1024;
      const shift = Math.sin(t * 0.00055) * 0.08;

      for (let y = 0; y < rows; y++) {
        const ty = y / Math.max(1, rows - 1);
        const shiftedY = Math.max(0, Math.min(1, ty + shift));
        const vSeg = shiftedY * (V_STOPS.length - 1);
        const vi = Math.min(V_STOPS.length - 2, Math.floor(vSeg));
        const vFrac = vSeg - vi;

        for (let x = 0; x < cols; x++) {
          const tx = x / Math.max(1, cols - 1);
          const thresh = (BAYER[y % 4][x % 4] + 0.5) / 16;
          const seamWave = Math.sin(ty * Math.PI * 2.5 + t * 0.0007) * 0.035;
          const eastFactor = isDesktop
            ? Math.max(0, Math.min(1, (tx - 0.05 + seamWave) / 0.24))
            : 1;

          const hWave = Math.sin(tx * Math.PI * 2 + t * 0.0006) * 0.06;
          const vf = Math.max(0, Math.min(1, vFrac + hWave));
          const skyCol = vf > thresh ? V_STOPS[vi + 1] : V_STOPS[vi];

          let col: string;
          if (eastFactor <= 0) {
            col = "#0A1430";
          } else if (eastFactor < 1) {
            const sSeg = eastFactor * 2;
            col =
              sSeg < 1
                ? sSeg > thresh
                  ? SEAM_RAMP[1]
                  : SEAM_RAMP[0]
                : sSeg - 1 > thresh
                  ? skyCol
                  : SEAM_RAMP[1];
          } else {
            col = skyCol;
          }

          ctx.fillStyle = col;
          ctx.fillRect(x, y, 1, 1);
        }
      }

      // Draw pixel stars (twinkling)
      for (let i = 0; i < STARS.length; i++) {
        const [sx, sy, sz] = STARS[i];
        const blink = 0.55 + 0.45 * Math.sin(t * 0.002 + i * 1.7);
        ctx.fillStyle = `rgba(255,255,255,${blink.toFixed(2)})`;
        const gx = Math.floor(sx * cols);
        const gy = Math.floor(sy * rows);
        ctx.fillRect(gx, gy, 1, 1);
        if (sz === 2) {
          ctx.fillRect(gx - 1, gy, 3, 1);
          ctx.fillRect(gx, gy - 1, 1, 3);
        }
      }

      // Draw pixel crescent moon in top-right
      const mx = Math.max(2, cols - 12);
      const my = 3;
      for (let y = 0; y < MOON_GRID.length; y += 2) {
        for (let x = 0; x < MOON_GRID[y].length; x += 2) {
          const ch = MOON_GRID[y][x];
          if (MOON_PAL[ch]) {
            ctx.fillStyle = MOON_PAL[ch];
            ctx.fillRect(mx + x / 2, my + y / 2, 1, 1);
          }
        }
      }
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const handleResize = () => {
      resizeCanvas();
      drawSky(phase);
    };

    resizeCanvas();
    window.addEventListener("resize", handleResize);

    if (reducedMotion) {
      drawSky(0);
    } else {
      const tick = (now: number) => {
        phase = now;
        drawSky(now);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.removeEventListener("resize", handleResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="ent-pixel-sky"
      data-testid="pixel-sky-canvas"
      aria-hidden="true"
    />
  );
}
