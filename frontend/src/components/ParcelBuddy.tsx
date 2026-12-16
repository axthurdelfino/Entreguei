interface ParcelBuddyProps {
  variant?: "prep" | "done";
  size?: number;
  className?: string;
}

const PAL_BLUE: Record<string, string> = {
  O: "#050B1D",
  N: "#132559",
  M: "#1E3F99",
  B: "#3B6EF5",
  L: "#6B9BFF",
  I: "#C7DBFF",
  W: "#FFFFFF",
  T: "#FDE68A",
  P: "#F472B6",
  S: "#93C5FD",
};

const PAL_GREEN: Record<string, string> = {
  O: "#041C12",
  N: "#0D4A2E",
  M: "#157A46",
  B: "#16A34A",
  L: "#4ADE80",
  I: "#BBF7D0",
  W: "#FFFFFF",
  T: "#FEF08A",
  P: "#FB7185",
  S: "#86EFAC",
};

const PREP_GRID = [
  "........................",
  "........................",
  "........................",
  "....OOOOOOOOOOOOOOOO....",
  "...OLLLLLLTTTTLLLLLLO...",
  "..OLBBBBBBTTTTBBBBBBMO..",
  "..OBBBBBBBTTTTBBBBBBMO..",
  "..OIIIIIIIIIIIIIIIIIMO..",
  "..OBBBBBBBBBBBBBBBBBMO..",
  "..OBBBOOOOBBBBOOOOBBMO..",
  "..OBBOWWOBBBBBOWWOBBMO..",
  "..OBBOWOOBBBBBOWOOBBMO..",
  "..OBBBOOOOBBBBOOOOBBMO..",
  "..OBPPBBBBBBBBBBBBPPMO..",
  "..OBBBBBBBBOOBBBBBBBMO..",
  "..OBBBBBBBBBBBBBBBBBMO..",
  "..OMBBBBBBBBBBBBBBBBMO..",
  "..OMMMMMMMMMMMMMMMMMNO..",
  "...ONNNNNNNNNNNNNNNNO...",
  "....OOOOOOOOOOOOOOOO....",
  "......OO........OO......",
  ".....ONNO......ONNO.....",
  "......OO........OO......",
  "........................",
];

const DONE_GRID = [
  "...........S............",
  "..........SWS...........",
  "..OOO......S......OOO...",
  ".OLLLO...........OLLLO..",
  ".OLBBLO.OOOOOOO.OLBBLO..",
  "..OLBBLOIIIIIIIOLLBBO...",
  "...OLBBBBBBBBBBBBBBO....",
  "..OIIIIIIIIIIIIIIIIIMO..",
  "..OBBBBBBBBBBBBBBBBBMO..",
  "..OBBBWWBBBBBBBBWWBBMO..",
  "..OBBWWBWBBBBBBWBWWBMO..",
  "..OBBBBBBBBBBBBBBBBBMO..",
  "..OBPPBBBBBBBBBBBBPPMO..",
  "..OBBBBBBWWWWWWBBBBBMO..",
  "..OBBBBBBBWWWWBBBBBBMO..",
  "..OBBBBBBBBBBBBBBBBBMO..",
  "..OMBBBBBBBBBBBBBBBBMO..",
  "..OMMMMMMMMMMMMMMMMMNO..",
  "...ONNNNNNNNNNNNNNNNO...",
  "....OOOOOOOOOOOOOOOO....",
  ".....OO..........OO.....",
  "....ONNO........ONNO....",
  ".....OO..........OO.....",
  "........................",
];

function buildPixels(grid: string[], palette: Record<string, string>) {
  const pixels: Array<{ x: number; y: number; fill: string }> = [];
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const fill = palette[ch];
      if (fill) pixels.push({ x, y, fill });
    }
  }
  return pixels;
}

const PREP_PIXELS = buildPixels(PREP_GRID, PAL_BLUE);
const DONE_PIXELS = buildPixels(DONE_GRID, PAL_GREEN);

export default function ParcelBuddy({
  variant = "prep",
  size = 32,
  className,
}: ParcelBuddyProps) {
  const pixels = variant === "done" ? DONE_PIXELS : PREP_PIXELS;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      {pixels.map((p, idx) => (
        <rect key={idx} x={p.x} y={p.y} width={1.04} height={1.04} fill={p.fill} />
      ))}
    </svg>
  );
}
