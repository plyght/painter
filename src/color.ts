export interface OklchColor {
  l: number;
  c: number;
  h: number;
}

export interface DecomposedColor {
  h: number;
  s: number;
  l: number;
}

const OKLCH_RE = /oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)/;

export function parseOklch(raw: string): OklchColor | null {
  const m = raw.match(OKLCH_RE);
  if (!m) return null;
  return { l: parseFloat(m[1]!), c: parseFloat(m[2]!), h: parseFloat(m[3]!) };
}

export function formatOklch(color: OklchColor): string {
  return `oklch(${color.l.toFixed(3)} ${color.c.toFixed(3)} ${color.h.toFixed(2)})`;
}

export function decomposeForShadcn(color: OklchColor): DecomposedColor {
  return {
    h: parseFloat(color.h.toFixed(2)),
    s: parseFloat((color.c * 100).toFixed(1)),
    l: parseFloat((color.l * 100).toFixed(1)),
  };
}

export function formatDecomposed(d: DecomposedColor): string {
  return `${d.l}% ${d.s}% ${d.h}`;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpAngle(a: number, b: number, t: number): number {
  let delta = ((b - a + 540) % 360) - 180;
  return ((a + delta * t) % 360 + 360) % 360;
}

function interpolateColor(a: OklchColor, b: OklchColor, t: number): OklchColor {
  return {
    l: lerp(a.l, b.l, t),
    c: lerp(a.c, b.c, t),
    h: lerpAngle(a.h, b.h, t),
  };
}

const FULL_SCALE = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

export function autoGeneratePalette(
  defined: Record<string, string>,
): Record<string, string> {
  const parsed: [number, OklchColor][] = [];
  for (const [shade, raw] of Object.entries(defined)) {
    const num = parseInt(shade, 10);
    const color = parseOklch(raw);
    if (!isNaN(num) && color) {
      parsed.push([num, color]);
    }
  }

  if (parsed.length < 2) return defined;

  parsed.sort((a, b) => a[0] - b[0]);

  const result: Record<string, string> = { ...defined };

  for (const target of FULL_SCALE) {
    if (result[String(target)]) continue;

    let lower = parsed[0]!;
    let upper = parsed[parsed.length - 1]!;
    for (let i = 0; i < parsed.length - 1; i++) {
      if (parsed[i]![0] <= target && parsed[i + 1]![0] >= target) {
        lower = parsed[i]!;
        upper = parsed[i + 1]!;
        break;
      }
    }

    const range = upper[0] - lower[0];
    const t = range === 0 ? 0 : (target - lower[0]) / range;
    result[String(target)] = formatOklch(interpolateColor(lower[1], upper[1], t));
  }

  return result;
}
