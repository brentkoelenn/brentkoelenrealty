import { createFrames } from "@/lib/frames";

// The farmhouse footage behind the home page opening. Four clips were joined
// into one walk and saved as numbered pictures in /public/farmhouse, so scroll
// position can choose the picture. All positions are in the clips' own
// 1920 x 1080 pixels.

const W = 1920;
const H = 1080;
const LAST = 387;
const AT_TV = 258;
const TV = { x: 548, y: 265, w: 824, h: 452 };
const MENU = 80;

// Progress through the section, and which picture belongs there.
const WALK: [p: number, frame: number][] = [
  [0, 0], [0.05, 0], [0.36, 129], [0.57, AT_TV], [0.765, AT_TV], [0.925, LAST], [1, LAST],
];
export const TV_FROM = 0.64;
export const TV_TO = 0.735;

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
export const ramp = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function frameAt(p: number) {
  let i = 0;
  while (i < WALK.length - 2 && p > WALK[i + 1][0]) i++;
  const [a, from] = WALK[i];
  const [b, to] = WALK[i + 1];
  return mix(from, to, clamp((p - a) / (b - a), 0, 1));
}

export interface Box { left: number; top: number; width: number; height: number }

/** Which part of the picture shows, and where it lands on the screen. */
function frameView(p: number, vw: number, vh: number) {
  const portrait = vw / vh < 0.85;
  const cover = Math.min(W, (H * vw) / vh);
  const atTv = ramp(0.55, TV_FROM - 0.005, p) * (1 - ramp(TV_TO + 0.005, 0.8, p));
  // Phones can't fit the whole house, so they start on the cows and drift to the door.
  const wide = portrait ? Math.max(cover, mix(ramp(0.3, 0.4, p) ? 620 : 760, cover, ramp(0.05, 0.24, p) * (1 - ramp(0.4, 0.5, p)) + ramp(0.77, 0.81, p))) : cover;
  const room = (vh - MENU) * 0.86;
  const tvWide = Math.min(W, Math.max((TV.h / room) * vw, TV.w / 0.94));
  const width = mix(wide, tvWide, atTv);
  let x = W / 2;
  if (portrait) {
    x = mix(390, W / 2, ramp(0.03, 0.17, p));
    x = mix(x, 640, ramp(0.36, 0.42, p) * (1 - ramp(0.46, 0.55, p)));
  }
  x = clamp(x, width / 2, W - width / 2);
  const scale = vw / width;
  const tall = vh / scale;
  // Keep the TV clear of the menu bar.
  const y = mix(H / 2, TV.y + TV.h / 2 - MENU / 2 / scale, atTv);
  const top = tall >= H ? (vh - H * scale) * (portrait ? mix(0.16, 0.5, ramp(0.06, 0.2, p)) : 0.5) : -clamp(y - tall / 2, 0, H - tall) * scale;
  return { scale, left: vw / 2 - x * scale, top };
}

export type Footage = Awaited<ReturnType<typeof createFootage>>;

export async function createFootage(canvas: HTMLCanvasElement, cows: HTMLVideoElement, small: boolean) {
  const ctx = canvas.getContext("2d", { alpha: false })!;
  const step = small ? 2 : 1;
  const folder = `/farmhouse/${small ? "s" : "l"}`;
  const stop = new AbortController();
  const frames = createFrames({
    pack: small ? "/farmhouse/walk-small" : "/farmhouse/walk",
    url: (i) => `${folder}/${String(i).padStart(3, "0")}.webp`,
    last: LAST,
    step,
    keep: small ? 12 : 18,
  });
  const stills: { front?: ImageBitmap; tv?: ImageBitmap; table?: ImageBitmap } = {};
  let dirty = true;
  let size = { w: 1, h: 1, ratio: 1 };

  const get = async (path: string) => {
    const res = await fetch(path, { signal: stop.signal });
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    return res.blob();
  };
  await frames.start(() => {
    dirty = true;
  });

  for (const name of ["front", "tv", "table"] as const)
    get(`/farmhouse/${name}.webp`)
      .then((file) => createImageBitmap(file))
      .then((bmp) => {
        stills[name] = bmp;
        dirty = true;
      })
      .catch(() => {});

  const draw = (src: CanvasImageSource, alpha: number, v: ReturnType<typeof frameView>) => {
    ctx.globalAlpha = alpha;
    ctx.drawImage(src, v.left, v.top, W * v.scale, H * v.scale);
  };
  let drawnAt = -1;

  return {
    resize(w: number, h: number, ratio: number) {
      size = { w, h, ratio };
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      dirty = true;
    },
    render(p: number): Box {
      const { w, h, ratio } = size;
      const v = frameView(p, w, h);
      const box = { left: v.left + TV.x * v.scale, top: v.top + TV.y * v.scale, width: TV.w * v.scale, height: TV.h * v.scale };
      const herd = (1 - ramp(0.028, 0.05, p)) * (cows.readyState >= 2 ? 1 : 0);
      if (cows.paused && herd) cows.play().catch(() => {});
      else if (!cows.paused && p > 0.06) cows.pause();
      if (!dirty && p === drawnAt && !herd) return box;
      dirty = false;
      drawnAt = p;
      const f = frameAt(p);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#060607";
      ctx.fillRect(0, 0, w, h);
      if (herd < 1) frames.draw(f, (img, alpha) => draw(img, alpha, v));
      if (herd) {
        draw(cows, herd, v);
        // A sharper photo of the house, with openings where the cows and grasses move.
        if (stills.front) draw(stills.front, herd, v);
      }
      const tv = ramp(0.57, 0.6, p) * (1 - ramp(0.762, 0.772, p));
      if (tv && stills.tv) draw(stills.tv, tv, v);
      const table = ramp(0.922, 0.935, p);
      if (table && stills.table) draw(stills.table, table, v);

      // Where the picture is shorter than a phone screen, its edges melt into black.
      ctx.globalAlpha = 1;
      const bottom = v.top + H * v.scale;
      for (const [edge, dir] of [[v.top, 1], [bottom, -1]] as const) {
        if (dir === 1 ? edge <= 1 : edge >= h - 1) continue;
        const soft = H * v.scale * 0.16;
        const g = ctx.createLinearGradient(0, edge, 0, edge + dir * soft);
        g.addColorStop(0, "rgb(6 6 7 / 1)");
        g.addColorStop(1, "rgb(6 6 7 / 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, dir === 1 ? edge - 1 : edge - soft, w, soft + 1);
      }
      return box;
    },
    dispose() {
      stop.abort();
      cows.pause();
      frames.dispose();
      stills.front?.close();
      stills.tv?.close();
      stills.table?.close();
    },
  };
}
