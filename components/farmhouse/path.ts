import { Vector3 } from "three";

// Everything about timing lives here. Progress runs 0 to 1 over the pinned
// section; each camera key says where to stand and what to look at.

export const FLOOR = 0.5;
export const TV = { x: -5.12, y: 1.86, z: 1.9, w: 2.3, h: 2.3 * (9 / 16) };
export const NOTEPAD = { x: 0.8, y: FLOOR + 0.79, z: -2.5 };

export const BEATS = {
  heroOut: [0.02, 0.1],
  doors: [0.19, 0.31],
  comeIn: [0.2, 0.25, 0.31, 0.36],
  tvLock: 0.62,
  tvLeave: 0.75,
  form: [0.89, 0.95],
} as const;

type Key = [t: number, px: number, py: number, pz: number, lx: number, ly: number, lz: number];

function keys(tvDistance: number, portrait: boolean): Key[] {
  const far = portrait ? 35 : 25;
  const lock: [number, number, number, number, number, number] = [TV.x + tvDistance, TV.y, TV.z, TV.x, TV.y, TV.z];
  return [
    [0, portrait ? -5 : -7.5, 1.9, far, portrait ? -2.1 : 0.4, 3.3, 0],
    [0.1, portrait ? -3.6 : -5, 1.95, far - 6, portrait ? -1.4 : 0.3, 3.1, 0],
    [0.22, -0.4, 2.05, 11.4, 0, 2.2, 3],
    [0.31, 0, 2.1, 7.7, 0.1, 2.0, 0],
    [0.41, 0.15, 2.1, 4.1, 0.5, 1.75, -4],
    [0.47, 0.35, 2.1, 2.9, -0.6, 1.75, -2.6],
    [0.55, 0.25, 2.0, 2.0, TV.x, 1.85, 1.4],
    [BEATS.tvLock, ...lock],
    [BEATS.tvLeave, ...lock],
    [0.82, -0.5, 2.1, 1.3, -1.9, 1.7, -2.2],
    [0.89, 0.55, 2.2, -0.2, 0.75, 1.4, -2.9],
    [0.96, NOTEPAD.x, 2.42, -1.74, NOTEPAD.x, NOTEPAD.y, NOTEPAD.z - 0.1],
    [1, NOTEPAD.x, 2.42, -1.74, NOTEPAD.x, NOTEPAD.y, NOTEPAD.z - 0.1],
  ];
}

// Monotone cubic: smooth through every key, never overshoots, and holds still
// where two keys match (at the TV and at the table).
function monotone(xs: number[], ys: number[]) {
  const n = xs.length;
  const d = xs.slice(1).map((x, i) => (ys[i + 1] - ys[i]) / (x - xs[i]));
  const m = new Array<number>(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] > 0) {
      const a = xs[i] - xs[i - 1];
      const b = xs[i + 1] - xs[i];
      m[i] = (3 * (a + b)) / ((2 * b + a) / d[i - 1] + (b + 2 * a) / d[i]);
    }
  }
  m[0] = d[0];
  return (x: number) => {
    let i = 0;
    while (i < n - 2 && x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    const t = Math.min(1, Math.max(0, (x - xs[i]) / h));
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * m[i + 1]
    );
  };
}

export function cameraPath(fovDegrees: number, aspect: number) {
  // Stand where the TV just fits the screen, clear of the menu bar.
  const half = Math.tan((fovDegrees * Math.PI) / 360);
  const distance = Math.max((TV.h / 2 / half) * 1.3, (TV.w / 2 / (half * aspect)) * 1.05);
  const k = keys(distance, aspect < 0.85);
  const times = k.map((row) => row[0]);
  const track = [1, 2, 3, 4, 5, 6].map((i) => monotone(times, k.map((row) => row[i])));
  return (p: number, position: Vector3, target: Vector3) => {
    position.set(track[0](p), track[1](p), track[2](p));
    target.set(track[3](p), track[4](p), track[5](p));
  };
}

export const ramp = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
