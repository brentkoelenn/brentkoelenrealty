import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

// All surfaces are painted in code, so there are no image downloads.

let seed = 7;
export const rand = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647;
  return a + (b - a) * (seed / 2147483647);
};
export const resetRandom = (s = 7) => {
  seed = s;
};

type Draw = (g: CanvasRenderingContext2D, size: number) => void;

export function paint(size: number, draw: Draw, metres = 1, height = size) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = height;
  draw(canvas.getContext("2d")!, size);
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  t.repeat.set(1 / metres, 1 / metres);
  return t;
}

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
};

function grain(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, n: number, alpha: number) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${rand() > 0.5 ? "0,0,0" : "255,240,215"},${rand(0, alpha)})`;
    if (w > h) g.fillRect(x + rand(-0.2, 1) * w, y + rand() * h, rand(0.1, 0.7) * w, rand(0.6, 2));
    else g.fillRect(x + rand() * w, y + rand(-0.2, 1) * h, rand(0.6, 2), rand(0.1, 0.7) * h);
  }
}

export const siding = () =>
  paint(512, (g, s) => {
    const rows = 7;
    const h = s / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * h;
      g.fillStyle = shade("#d8d2c4", rand(0.86, 1));
      g.fillRect(0, y, s, h);
      grain(g, 0, y, s, h, 70, 0.1);
      // Paint worn through to bare wood along the lower edges.
      for (let i = 0; i < 9; i++) {
        g.fillStyle = `rgba(96,82,66,${rand(0.1, 0.42)})`;
        g.fillRect(rand(0, s), y + h - rand(5, 22), rand(8, 60), rand(2, 12));
      }
      const lip = g.createLinearGradient(0, y + h - 13, 0, y + h);
      lip.addColorStop(0, "rgba(0,0,0,0)");
      lip.addColorStop(1, "rgba(0,0,0,.72)");
      g.fillStyle = lip;
      g.fillRect(0, y + h - 13, s, 13);
    }
  }, 1.15);

export const shingles = () =>
  paint(512, (g, s) => {
    const rows = 8;
    const h = s / rows;
    for (let r = 0; r < rows; r++) {
      let x = r % 2 ? -36 : 0;
      while (x < s) {
        const w = rand(44, 84);
        g.fillStyle = shade("#3a3532", rand(0.7, 1.25));
        g.fillRect(x, r * h, w - 3, h);
        grain(g, x, r * h, w - 3, h, 8, 0.12);
        x += w;
      }
      g.fillStyle = "rgba(0,0,0,.6)";
      g.fillRect(0, r * h + h - 6, s, 6);
    }
  }, 1.6);

export const boards = (base: string, count: number, metres: number, gap = 0.55, fullLength = false) =>
  paint(1024, (g, s) => {
    const w = s / count;
    for (let i = 0; i < count; i++) {
      let y = fullLength ? 0 : -rand(0, s);
      while (y < s) {
        const len = fullLength ? s : rand(0.7, 1.3) * s;
        g.fillStyle = shade(base, rand(0.76, 1.14));
        g.fillRect(i * w, y, w, len);
        grain(g, i * w, y, w, len, 90, 0.13);
        if (!fullLength) {
          g.fillStyle = `rgba(0,0,0,${gap})`;
          g.fillRect(i * w, y, w, 3);
        }
        y += len;
      }
      g.fillStyle = `rgba(0,0,0,${gap})`;
      g.fillRect(i * w, 0, 3, s);
    }
  }, metres);

export const wood = (base: string) =>
  paint(512, (g, s) => {
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    grain(g, 0, 0, s, s, 700, 0.14);
  }, 1.1);

export const plaster = (base: string) =>
  paint(256, (g, s) => {
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(${rand() > 0.5 ? "0,0,0" : "255,255,255"},.011)`;
      g.beginPath();
      g.arc(rand(0, s), rand(0, s), rand(2, 16), 0, 7);
      g.fill();
    }
  }, 2);

export const brick = () =>
  paint(512, (g, s) => {
    g.fillStyle = "#4b423b";
    g.fillRect(0, 0, s, s);
    const h = s / 12;
    for (let r = 0; r < 12; r++)
      for (let x = r % 2 ? -44 : 0; x < s; x += 88) {
        g.fillStyle = shade("#8a4636", rand(0.7, 1.15));
        g.fillRect(x + 3, r * h + 3, 82, h - 6);
      }
  }, 1);

export const cloth = (base: string) =>
  paint(256, (g, s) => {
    g.fillStyle = base;
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < s; i += 4) {
      g.fillStyle = `rgba(0,0,0,${rand(0.03, 0.12)})`;
      g.fillRect(0, i, s, 2);
      g.fillStyle = `rgba(255,255,255,${rand(0.01, 0.06)})`;
      g.fillRect(i, 0, 2, s);
    }
  }, 0.6);

export const grass = () =>
  paint(1024, (g, s) => {
    g.fillStyle = "#2b2f1c";
    g.fillRect(0, 0, s, s);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = `rgba(${Math.round(rand(20, 92))},${Math.round(rand(34, 84))},${Math.round(rand(14, 38))},.32)`;
      g.beginPath();
      g.arc(rand(0, s), rand(0, s), rand(1, 9), 0, 7);
      g.fill();
    }
  }, 9);

export const rug = () =>
  paint(768, (g, s) => {
    const h = s * 0.7;
    g.fillStyle = "#5a1f18";
    g.fillRect(0, 0, s, h);
    const frame = (inset: number, colour: string, w: number) => {
      g.strokeStyle = colour;
      g.lineWidth = w;
      g.strokeRect(inset, inset, s - inset * 2, h - inset * 2);
    };
    frame(16, "#d2b98c", 8);
    frame(40, "#20303a", 26);
    frame(66, "#d2b98c", 4);
    for (let y = 0; y < 5; y++)
      for (let x = 0; x < 8; x++) {
        const cx = 118 + x * 76;
        const cy = 114 + y * 78;
        g.fillStyle = (x + y) % 2 ? "#c79a5b" : "#24404a";
        g.beginPath();
        g.moveTo(cx, cy - 26);
        g.lineTo(cx + 24, cy);
        g.lineTo(cx, cy + 26);
        g.lineTo(cx - 24, cy);
        g.fill();
        g.fillStyle = "#5a1f18";
        g.fillRect(cx - 5, cy - 5, 10, 10);
      }
    for (let i = 0; i < h; i += 3) {
      g.fillStyle = "rgba(0,0,0,.1)";
      g.fillRect(0, i, s, 1);
    }
  }, 1, 538);

// A lit window seen from outside: lamplight, curtains and a sill.
export const litWindow = () =>
  paint(256, (g, s) => {
    const h = s * 1.5;
    const light = g.createRadialGradient(s * 0.55, h * 0.45, 10, s * 0.5, h * 0.5, h * 0.75);
    light.addColorStop(0, "#ffdf9e");
    light.addColorStop(0.45, "#f2a44c");
    light.addColorStop(1, "#8a3d14");
    g.fillStyle = light;
    g.fillRect(0, 0, s, h);
    for (const side of [0, 1]) {
      for (let i = 0; i < 9; i++) {
        const w = s * 0.035;
        const x = side ? s - (i + 1) * w : i * w;
        g.fillStyle = `rgba(${i % 2 ? "120,58,26" : "190,110,58"},.86)`;
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x + w, 0);
        const pull = side ? w * i * 0.5 : -w * i * 0.5;
        g.lineTo(x + w + pull, h);
        g.lineTo(x + pull, h);
        g.fill();
      }
    }
  }, 1, 384);

export const glow = () =>
  paint(128, (g, s) => {
    const c = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    c.addColorStop(0, "rgba(255,255,255,1)");
    c.addColorStop(0.25, "rgba(255,255,255,.38)");
    c.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = c;
    g.fillRect(0, 0, s, s);
  });

export const notepaper = () =>
  paint(256, (g, s) => {
    const h = s * 1.4;
    g.fillStyle = "#f3ead2";
    g.fillRect(0, 0, s, h);
    g.fillStyle = "#9f3a2c";
    g.fillRect(0, 0, s, 26);
    g.fillStyle = "rgba(70,100,140,.4)";
    for (let y = 58; y < h; y += 22) g.fillRect(0, y, s, 1.5);
    g.fillStyle = "rgba(180,60,50,.5)";
    g.fillRect(34, 26, 1.5, h);
  }, 1, 358);
