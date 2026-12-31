import {
  AdditiveBlending, BufferGeometry, CanvasTexture, Color, DoubleSide, ExtrudeGeometry, Group, LatheGeometry, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, PointLight, Shape, Sprite, SpriteMaterial, Texture, TorusGeometry, Vector2,
} from "three";
import { Hole, Kit } from "./kit";
import { FLOOR, NOTEPAD, TV } from "./path";
import * as tex from "./textures";
import { rand } from "./textures";

const W = 5.5; // half width
const D = 5; // half depth
const CEIL = FLOOR + 2.95;
const EAVE = 4.95;
const RIDGE = 8.3;

type Win = { wall: "front" | "back" | "left" | "right"; c: number; w: number; y0: number; y1: number };
const WINDOWS: Win[] = [
  { wall: "front", c: -3.3, w: 1.15, y0: 1.35, y1: 3.05 },
  { wall: "front", c: 3.3, w: 1.15, y0: 1.35, y1: 3.05 },
  { wall: "left", c: -2.9, w: 1.1, y0: 1.5, y1: 3.05 },
  { wall: "right", c: 2.3, w: 1.2, y0: 1.35, y1: 3.05 },
  { wall: "right", c: -2.7, w: 1.2, y0: 1.5, y1: 3.05 },
  { wall: "back", c: 0.8, w: 1.9, y0: 1.72, y1: 3.0 },
];
const DOOR: Hole = { x0: -0.95, x1: 0.95, y0: FLOOR, y1: FLOOR + 2.3 };
const holes = (wall: Win["wall"]): Hole[] =>
  WINDOWS.filter((w) => w.wall === wall).map((w) => ({ x0: w.c - w.w / 2, x1: w.c + w.w / 2, y0: w.y0, y1: w.y1 }));

const std = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial({ roughness: 0.85, ...o });

export function createHouse(small: boolean) {
  const house = new Group();
  const kit = new Kit();

  const sidingT = tex.siding();
  const floorT = tex.boards("#7a5233", 8, 1.5);
  const beadT = tex.boards("#6f7d6c", 10, 1.1, 0.35, true);
  const m = {
    siding: std({ map: sidingT, bumpMap: sidingT, bumpScale: 1.5 }),
    trim: std({ color: "#cfc8b8" }),
    roof: std({ map: tex.shingles(), side: DoubleSide }),
    brick: std({ map: tex.brick() }),
    shutter: std({ color: "#1d2b26" }),
    porch: std({ map: tex.boards("#6d6458", 7, 1.1) }),
    plaster: std({ map: tex.plaster("#d9cbb0"), roughness: 0.95 }),
    kitchenWall: std({ map: tex.plaster("#d3cdb8"), roughness: 0.95 }),
    bead: std({ map: beadT, bumpMap: beadT, bumpScale: 0.6 }),
    ceiling: std({ map: tex.boards("#b7aa92", 9, 1.6, 0.3) }),
    floor: std({ map: floorT, bumpMap: floorT, bumpScale: 0.8, roughness: 0.55 }),
    beam: std({ map: tex.wood("#4a2f1d"), roughness: 0.9 }),
    wood: std({ map: tex.wood("#7b4c2b"), roughness: 0.6 }),
    darkWood: std({ map: tex.wood("#3d2415"), roughness: 0.55 }),
    paleWood: std({ map: tex.wood("#a87b4e"), roughness: 0.6 }),
    leather: std({ map: tex.cloth("#6d3a20"), roughness: 0.55 }),
    wool: std({ map: tex.cloth("#8d2f22") }),
    cream: std({ map: tex.cloth("#cdbf9f") }),
    sage: std({ color: "#5f7060", roughness: 0.6 }),
    enamel: std({ color: "#ece4d0", roughness: 0.22 }),
    iron: std({ color: "#141414", roughness: 0.5, metalness: 0.5 }),
    brass: std({ color: "#b98a43", roughness: 0.32, metalness: 0.85 }),
    steel: std({ color: "#9a9a98", roughness: 0.3, metalness: 0.8 }),
    tile: std({ color: "#cfd3c6", roughness: 0.3 }),
    leaf: std({ color: "#3f5a30", side: DoubleSide }),
    clay: std({ color: "#96502f" }),
    apple: std({ color: "#a02418", roughness: 0.35 }),
    bulb: new MeshBasicMaterial({ color: new Color(3.2, 2.1, 1.1) }),
    shade: std({ color: "#e8c48a", emissive: "#e08a34", emissiveIntensity: 0.9, side: DoubleSide }),
    ember: new MeshBasicMaterial({ color: new Color(3, 0.95, 0.22) }),
  };

  // ---- Shell: siding outside, plaster inside, with real openings
  const front = [...holes("front"), DOOR];
  kit.wall(m.siding, "x", -W, W, 0, EAVE, D - 0.05, 0.1, front);
  kit.wall(m.plaster, "x", -W + 0.1, W - 0.1, FLOOR, CEIL, D - 0.15, 0.1, front);
  kit.wall(m.siding, "x", -W, W, 0, EAVE, -D + 0.05, 0.1, holes("back"));
  kit.wall(m.kitchenWall, "x", -W + 0.1, W - 0.1, FLOOR, CEIL, -D + 0.15, 0.1, holes("back"));
  for (const [side, s] of [["left", -1], ["right", 1]] as const) {
    kit.wall(m.siding, "z", -D, D, 0, EAVE, s * (W - 0.05), 0.1, holes(side));
    kit.wall(m.plaster, "z", -0.5, D - 0.2, FLOOR, CEIL, s * (W - 0.15), 0.1, holes(side));
    kit.wall(m.kitchenWall, "z", -D + 0.2, -0.5, FLOOR, CEIL, s * (W - 0.15), 0.1, holes(side));
    const gable = new Shape([new Vector2(-D, EAVE), new Vector2(D, EAVE), new Vector2(0, RIDGE)]);
    kit.add(m.siding, new ExtrudeGeometry(gable, { depth: 0.1, bevelEnabled: false }), [s * W - 0.05, 0, 0], [0, Math.PI / 2, 0]);
  }
  kit.box(m.floor, [W * 2 - 0.2, 0.08, D * 2 - 0.2], [0, FLOOR - 0.04, 0]);
  kit.box(m.ceiling, [W * 2 - 0.2, 0.06, D * 2 - 0.2], [0, CEIL + 0.03, 0]);
  kit.box(m.brick, [W * 2 + 0.06, 0.45, D * 2 + 0.06], [0, 0.2, 0]);
  for (const s of [-1, 1]) for (const z of [-D, D]) kit.box(m.trim, [0.18, EAVE, 0.18], [s * W, EAVE / 2, z]);

  // ---- Main roof, plus the steep centre gable common on old Ontario farmhouses
  const slope = Math.hypot(D + 0.5, RIDGE - EAVE + 0.35);
  const tilt = Math.atan2(RIDGE - EAVE + 0.35, D + 0.5);
  for (const s of [-1, 1]) {
    kit.box(m.roof, [W * 2 + 0.9, 0.12, slope], [0, (RIDGE + EAVE - 0.25) / 2, (s * (D + 0.5)) / 2], [s * tilt, 0, 0]);
    kit.box(m.trim, [W * 2 + 0.95, 0.2, 0.08], [0, EAVE - 0.35, s * (D + 0.52)]);
    for (const x of [-W - 0.44, W + 0.44]) kit.box(m.trim, [0.07, 0.24, slope], [x, (RIDGE + EAVE - 0.35) / 2, (s * (D + 0.5)) / 2], [s * tilt, 0, 0]);
  }
  const gw = 1.9;
  const peak = 7.95;
  const arch = { w: 0.42, y0: 5.15, y1: 6.25 };
  const face = new Shape([new Vector2(-gw, EAVE - 0.3), new Vector2(gw, EAVE - 0.3), new Vector2(0, peak)]);
  const cut = new Shape();
  cut.moveTo(-arch.w, arch.y0).lineTo(arch.w, arch.y0).lineTo(arch.w, arch.y1);
  cut.quadraticCurveTo(arch.w, arch.y1 + 0.42, 0, arch.y1 + 0.68).quadraticCurveTo(-arch.w, arch.y1 + 0.42, -arch.w, arch.y1);
  face.holes.push(cut);
  kit.add(m.siding, new ExtrudeGeometry(face, { depth: 0.1, bevelEnabled: false }), [0, 0, D]);
  const gl = Math.hypot(gw + 0.3, peak - EAVE + 0.75);
  const gt = Math.atan2(peak - EAVE + 0.75, gw + 0.3);
  for (const s of [-1, 1]) {
    const p: [number, number, number] = [(s * (gw + 0.3)) / 2, (peak + EAVE - 0.45) / 2 + 0.05, D - 1.9];
    kit.box(m.roof, [gl, 0.1, 4.7], p, [0, 0, -s * gt]);
    kit.box(m.trim, [gl, 0.22, 0.07], [p[0], p[1] - 0.06, D + 0.47], [0, 0, -s * gt]);
    // Gingerbread along the gable edge
    for (let i = 1; i < 9; i++) {
      const t = i / 9;
      kit.box(m.trim, [0.17, 0.17, 0.05], [s * (gw + 0.3) * t, peak + 0.05 - (peak - EAVE + 0.75) * t - 0.2, D + 0.46], [0, 0, Math.PI / 4]);
    }
  }
  kit.rod(m.trim, 0.015, 0.05, 0.75, [0, peak + 0.35, D + 0.46]);
  for (const x of [-4.5, 4.5]) {
    kit.box(m.brick, [0.7, 2.2, 0.7], [x, RIDGE + 0.35, 0]);
    kit.box(m.brick, [0.86, 0.16, 0.86], [x, RIDGE + 1.4, 0]);
  }

  // ---- Windows: frames, bars and shutters
  const lit: BufferGeometry[] = [];
  const pane = (w: number, h: number, x: number, y: number, z: number, turn: number) => {
    const g = new PlaneGeometry(w, h);
    g.rotateY(turn).translate(x, y, z);
    lit.push(g);
  };
  for (const w of WINDOWS) {
    const h = w.y1 - w.y0;
    const y = (w.y0 + w.y1) / 2;
    const turn = { front: 0, back: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 }[w.wall];
    const out = w.wall === "front" || w.wall === "back" ? D : W;
    const origin: [number, number, number] =
      w.wall === "front" || w.wall === "back" ? [w.c, y, 0] : [0, y, w.c];
    kit.at(origin, turn);
    for (const z of [out + 0.02, out - 0.21]) {
      for (const s of [-1, 1]) {
        kit.box(m.trim, [0.11, h + 0.22, 0.05], [s * (w.w / 2 + 0.05), 0, z]);
        kit.box(m.trim, [w.w + 0.2, 0.11, 0.05], [0, s * (h / 2 + 0.05), z]);
      }
    }
    kit.box(m.trim, [w.w + 0.34, 0.06, 0.18], [0, -h / 2 - 0.03, out + 0.06]);
    kit.box(m.trim, [w.w, 0.05, 0.05], [0, 0, out - 0.05]);
    kit.box(m.trim, [0.035, h, 0.05], [0, 0, out - 0.05]);
    if (w.wall !== "back") {
      for (const s of [-1, 1]) {
        kit.box(m.shutter, [0.42, h + 0.1, 0.05], [s * (w.w / 2 + 0.33), 0, out + 0.03]);
        for (let i = 0; i < 9; i++) kit.box(m.shutter, [0.34, 0.05, 0.03], [s * (w.w / 2 + 0.33), -h / 2 + 0.14 + (i * (h - 0.2)) / 8, out + 0.065], [0.5, 0, 0]);
      }
    }
    kit.at();
    const off = out - 0.07;
    if (w.wall === "front") pane(w.w, h, w.c, y, off, 0);
    else if (w.wall === "back") pane(w.w, h, w.c, y, -off, Math.PI);
    else pane(w.w, h, w.wall === "left" ? -off : off, y, w.c, turn);
  }
  pane(arch.w * 2, 1.8, 0, 6.02, D + 0.03, 0);
  kit.box(m.trim, [0.04, 1.7, 0.05], [0, 5.98, D + 0.07]);
  kit.box(m.trim, [0.84, 0.04, 0.05], [0, 5.72, D + 0.07]);
  for (const s of [-1, 1]) {
    kit.box(m.trim, [0.09, 1.15, 0.06], [s * 0.46, 5.7, D + 0.12]);
    kit.box(m.trim, [0.09, 0.78, 0.06], [s * 0.245, 6.58, D + 0.12], [0, 0, s * 0.62]);
  }
  kit.box(m.trim, [1.1, 0.08, 0.14], [0, 5.1, D + 0.14]);

  // These face outward only, so from inside you look through to the real outdoors.
  const litMaterial = new MeshBasicMaterial({ map: tex.litWindow() });
  litMaterial.color.setRGB(1.5, 1.32, 1.15);
  lit.forEach((g) => house.add(new Mesh(g, litMaterial)));

  // ---- Porch
  const pz = D + 2.5;
  kit.box(m.porch, [9.6, 0.1, 2.5], [0, FLOOR - 0.05, D + 1.25]);
  kit.box(m.trim, [9.6, 0.28, 0.06], [0, FLOOR - 0.22, pz]);
  const pr = Math.hypot(2.9, 0.62);
  kit.box(m.roof, [10.1, 0.1, pr], [0, 3.85, D + 1.4], [Math.atan2(0.62, 2.9), 0, 0]);
  kit.box(m.trim, [9.9, 0.22, 0.12], [0, 3.42, pz - 0.05]);
  kit.box(m.ceiling, [9.6, 0.04, 2.5], [0, 3.44, D + 1.25]);
  for (const x of [-4.7, -2.9, -1.25, 1.25, 2.9, 4.7]) {
    kit.box(m.trim, [0.15, 2.85, 0.15], [x, FLOOR + 1.42, pz - 0.1]);
    kit.box(m.trim, [0.24, 0.12, 0.24], [x, FLOOR + 0.06, pz - 0.1]);
    kit.box(m.trim, [0.24, 0.1, 0.24], [x, 3.28, pz - 0.1]);
    for (const s of [-1, 1]) if (Math.abs(x + s * 0.3) < 4.8) kit.box(m.trim, [0.5, 0.06, 0.06], [x + s * 0.24, 3.1, pz - 0.1], [0, 0, s * 0.8]);
  }
  for (const [a, b] of [[-4.7, -2.9], [-2.9, -1.25], [1.25, 2.9], [2.9, 4.7]]) {
    const c = (a + b) / 2;
    kit.box(m.trim, [b - a, 0.07, 0.09], [c, FLOOR + 0.88, pz - 0.1]);
    kit.box(m.trim, [b - a, 0.06, 0.06], [c, FLOOR + 0.14, pz - 0.1]);
    for (let x = a + 0.17; x < b - 0.08; x += 0.155) kit.box(m.trim, [0.035, 0.7, 0.035], [x, FLOOR + 0.5, pz - 0.1]);
  }
  for (let i = 0; i < 3; i++) kit.box(m.porch, [2.4, 0.07, 0.36], [0, FLOOR - 0.13 - i * 0.14, pz + 0.18 + i * 0.32]);
  for (let i = 0; i < 3; i++) kit.box(m.trim, [2.3, 0.14, 0.03], [0, FLOOR - 0.23 - i * 0.14, pz + 0.05 + i * 0.32]);
  // Rocking chair, milk can and pots
  kit.at([-2.55, FLOOR, D + 1.15], 0.35);
  kit.box(m.wood, [0.58, 0.05, 0.52], [0, 0.42, 0]);
  for (const s of [-1, 1]) {
    kit.box(m.wood, [0.045, 1.15, 0.045], [s * 0.26, 0.72, -0.27], [-0.18, 0, 0]);
    kit.box(m.wood, [0.045, 0.6, 0.045], [s * 0.26, 0.35, 0.22]);
    kit.box(m.wood, [0.06, 0.04, 0.6], [s * 0.28, 0.65, -0.02]);
    kit.box(m.wood, [0.045, 0.05, 0.95], [s * 0.26, 0.06, 0]);
  }
  for (let i = -2; i < 3; i++) kit.box(m.wood, [0.045, 0.72, 0.02], [i * 0.095, 0.82, -0.29], [-0.18, 0, 0]);
  kit.at([2.35, FLOOR, D + 0.7]);
  kit.rod(m.steel, 0.19, 0.19, 0.48, [0, 0.24, 0]).rod(m.steel, 0.1, 0.19, 0.14, [0, 0.55, 0]).rod(m.steel, 0.12, 0.11, 0.1, [0, 0.66, 0]);
  for (const x of [-1.38, 1.38]) {
    kit.at([x, FLOOR, D + 0.45]);
    kit.rod(m.clay, 0.2, 0.14, 0.34, [0, 0.17, 0]);
    for (let i = 0; i < 60; i++) {
      const a = rand(0, 6.3);
      kit.add(m.leaf, new PlaneGeometry(0.022, 0.36), [Math.cos(a) * 0.11, 0.46 + rand(-0.05, 0.12), Math.sin(a) * 0.11], [rand(-0.5, 0.5), a, rand(-0.55, 0.55)]);
    }
  }
  kit.at();

  // ---- Door frame and transom
  for (const z of [D + 0.02, D - 0.22]) {
    for (const s of [-1, 1]) kit.box(m.trim, [0.16, 2.5, 0.06], [s * 1.03, FLOOR + 1.22, z]);
    kit.box(m.trim, [2.4, 0.2, 0.08], [0, FLOOR + 2.4, z]);
  }

  // ---- Room between: wide cased opening through to the kitchen
  const gap: Hole = { x0: -2.5, x1: 3.5, y0: FLOOR, y1: FLOOR + 2.5 };
  kit.wall(m.plaster, "x", -W + 0.2, W - 0.2, FLOOR, CEIL, -0.45, 0.08, [gap]);
  kit.wall(m.kitchenWall, "x", -W + 0.2, W - 0.2, FLOOR, CEIL, -0.54, 0.08, [gap]);
  for (const x of [gap.x0, gap.x1]) kit.box(m.beam, [0.2, 2.5, 0.26], [x, FLOOR + 1.25, -0.5]);
  kit.box(m.beam, [6.3, 0.26, 0.28], [0.5, FLOOR + 2.56, -0.5]);
  for (const z of [3.9, 2.6, 1.3, 0.25, -1.7, -2.9, -4.1]) kit.box(m.beam, [W * 2 - 0.2, 0.17, 0.17], [0, CEIL - 0.07, z]);
  // Beadboard to waist height
  const wains = (axis: "x" | "z", a: number, b: number, at: number, cutouts: Hole[] = []) => {
    kit.wall(m.bead, axis, a, b, FLOOR, FLOOR + 0.82, at, 0.03, cutouts);
    kit.wall(m.trim, axis, a, b, FLOOR + 0.82, FLOOR + 0.88, at, 0.06, cutouts);
    kit.wall(m.trim, axis, a, b, FLOOR, FLOOR + 0.13, at, 0.05, cutouts);
  };
  wains("z", -0.4, D - 0.2, -W + 0.215);
  wains("z", -0.4, D - 0.2, W - 0.215);
  wains("x", -W + 0.2, gap.x0 - 0.1, -0.39);
  wains("x", gap.x1 + 0.1, W - 0.2, -0.39);

  // ---- Living room
  kit.at([TV.x + 0.03, FLOOR, TV.z], Math.PI / 2);
  kit.soft(m.darkWood, [2.9, 0.06, 0.52], [0, 0.63, 0], 0.015);
  kit.box(m.darkWood, [2.8, 0.52, 0.46], [0, 0.34, 0]);
  for (let i = 0; i < 4; i++) {
    kit.soft(m.wood, [0.64, 0.42, 0.03], [-1.02 + i * 0.68, 0.34, 0.24], 0.01);
    kit.ball(m.brass, 0.018, [-1.02 + i * 0.68 + (i % 2 ? -0.25 : 0.25), 0.36, 0.265], 8);
  }
  for (const x of [-1.3, 1.3]) kit.box(m.darkWood, [0.08, 0.1, 0.4], [x, 0.05, 0]);
  // TV body; the picture itself is added separately so it can glow
  const ty = TV.y - FLOOR;
  kit.soft(m.iron, [TV.w + 0.09, TV.h + 0.09, 0.05], [0, ty, -0.06], 0.012);
  kit.box(m.iron, [0.7, 0.03, 0.26], [0, 0.675, -0.03]).box(m.iron, [0.12, 0.1, 0.03], [0, 0.7, -0.09]);
  kit.at();

  // Bookcase to the left of the TV wall, lamp and plant to the right
  const books = ["#7b2d22", "#24434d", "#c39a55", "#3f5138", "#d8cdb2", "#54301d", "#1f2933"].map((c) => std({ color: c }));
  kit.at([-W + 0.42, FLOOR, 4.15], Math.PI / 2);
  kit.box(m.darkWood, [1.15, 2.2, 0.03], [0, 1.1, -0.17]);
  for (const s of [-1, 1]) kit.box(m.darkWood, [0.05, 2.2, 0.36], [s * 0.57, 1.1, 0]);
  for (let i = 0; i < 6; i++) {
    const y = 0.05 + i * 0.42;
    kit.box(m.darkWood, [1.15, 0.04, 0.36], [0, y, 0]);
    if (i === 5) break;
    for (let x = -0.5; x < 0.42; ) {
      const w = rand(0.03, 0.065);
      const h = rand(0.22, 0.33);
      if (rand() > 0.12) kit.box(books[Math.floor(rand(0, books.length))], [w - 0.004, h, 0.24], [x + w / 2, y + 0.02 + h / 2, 0.02], [0, 0, rand() > 0.93 ? 0.16 : 0]);
      x += w;
    }
  }
  kit.at([-W + 0.6, FLOOR, 0.05]);
  kit.rod(m.brass, 0.15, 0.17, 0.03, [0, 0.015, 0]).rod(m.brass, 0.014, 0.014, 1.5, [0, 0.77, 0]);
  kit.add(m.shade, new LatheGeometry([new Vector2(0.24, 0), new Vector2(0.15, 0.3)], 24), [0, 1.42, 0]);
  kit.ball(m.bulb, 0.05, [0, 1.52, 0]);

  // Sofa facing the TV
  kit.at([2.35, FLOOR, 1.9], -Math.PI / 2);
  kit.soft(m.leather, [2.4, 0.28, 0.92], [0, 0.29, 0], 0.05);
  kit.soft(m.leather, [2.4, 0.66, 0.24], [0, 0.62, -0.38], 0.09, [-0.1, 0, 0]);
  for (const s of [-1, 1]) {
    kit.soft(m.leather, [0.25, 0.5, 0.94], [s * 1.17, 0.44, 0], 0.1);
    kit.soft(m.leather, [1.02, 0.18, 0.72], [s * 0.52, 0.5, 0.08], 0.07);
    kit.soft(m.leather, [1.0, 0.44, 0.18], [s * 0.52, 0.76, -0.24], 0.08, [-0.14, 0, 0]);
    for (const z of [-0.38, 0.38]) kit.rod(m.darkWood, 0.03, 0.02, 0.16, [s * 1.1, 0.08, z]);
  }
  kit.soft(m.wool, [0.44, 0.44, 0.15], [-0.78, 0.78, -0.06], 0.07, [-0.3, 0.2, 0.1]);
  kit.soft(m.cream, [0.4, 0.4, 0.14], [0.8, 0.76, -0.05], 0.065, [-0.3, -0.25, -0.12]);
  kit.soft(m.wool, [0.62, 0.035, 0.62], [0.3, 0.965, -0.36], 0.015, [-0.1, 0, 0]);
  // Coffee table
  kit.at([-1.35, FLOOR, 1.9]);
  kit.soft(m.paleWood, [0.75, 0.07, 1.3], [0, 0.42, 0], 0.02);
  for (const x of [-0.3, 0.3]) for (const z of [-0.56, 0.56]) kit.box(m.paleWood, [0.075, 0.4, 0.075], [x, 0.2, z]);
  kit.box(m.paleWood, [0.6, 0.03, 1.1], [0, 0.14, 0]);
  kit.box(books[1], [0.2, 0.035, 0.28], [0.05, 0.475, 0.28], [0, 0.3, 0]).box(books[2], [0.18, 0.03, 0.25], [0.05, 0.508, 0.28], [0, 0.05, 0]);
  kit.rod(m.enamel, 0.042, 0.036, 0.1, [-0.12, 0.505, -0.22]);
  // Armchair by the front window
  kit.at([-2.75, FLOOR, 4.05], Math.PI - 0.55);
  kit.soft(m.cream, [0.86, 0.3, 0.8], [0, 0.3, 0], 0.07).soft(m.cream, [0.86, 0.78, 0.22], [0, 0.74, -0.33], 0.1, [-0.14, 0, 0]);
  for (const s of [-1, 1]) kit.soft(m.cream, [0.2, 0.42, 0.78], [s * 0.4, 0.5, 0], 0.09);
  // Wood stove against the partition
  kit.at([4.45, FLOOR, 0.15]);
  kit.box(m.brick, [1.5, 0.08, 1.0], [0, 0.04, 0.05]);
  kit.soft(m.iron, [0.78, 0.66, 0.56], [0, 0.6, 0], 0.03).box(m.iron, [0.9, 0.05, 0.66], [0, 0.95, 0]);
  for (const x of [-0.32, 0.32]) for (const z of [-0.2, 0.2]) kit.rod(m.iron, 0.035, 0.025, 0.22, [x, 0.18, z]);
  kit.rod(m.iron, 0.08, 0.08, 2.0, [0, 1.97, -0.06]);
  kit.box(m.ember, [0.42, 0.26, 0.02], [0, 0.6, 0.285]);
  for (let i = -2; i < 3; i++) kit.box(m.iron, [0.018, 0.3, 0.02], [i * 0.095, 0.6, 0.3]);
  for (const y of [0.45, 0.75]) kit.box(m.iron, [0.5, 0.03, 0.03], [0, y, 0.3]);
  for (let i = 0; i < 9; i++) kit.rod(m.beam, 0.055, 0.055, 0.42, [-0.98 + (i % 3) * 0.115, 0.06 + Math.floor(i / 3) * 0.105, 0.1], [Math.PI / 2, 0, 0], 8);
  kit.at();
  // Pictures on the partition
  const art = ["#3a4a45", "#8b5a33", "#2c3440"].map((c) => std({ color: c }));
  ([[-4.7, 2.35, 0.62, 0.46], [-3.75, 2.45, 0.5, 0.66], [-4.65, 1.78, 0.42, 0.34]] as const).forEach(([x, y, w, h], i) => {
    kit.box(m.darkWood, [w, h, 0.04], [x, y, -0.385]).box(m.cream, [w - 0.08, h - 0.08, 0.01], [x, y, -0.362]).box(art[i], [w - 0.2, h - 0.18, 0.01], [x, y, -0.356]);
  });
  // Coat hooks and a hall runner of light by the door
  kit.box(m.wood, [0.9, 0.1, 0.03], [1.75, FLOOR + 1.7, D - 0.215]);

  // ---- Kitchen
  const cz = -D + 0.52;
  const run = (x0: number, x1: number) => {
    const w = x1 - x0;
    const c = (x0 + x1) / 2;
    kit.box(m.sage, [w, 0.78, 0.58], [c, FLOOR + 0.49, cz]).box(m.iron, [w, 0.1, 0.5], [c, FLOOR + 0.05, cz]);
    kit.soft(m.paleWood, [w + 0.03, 0.05, 0.65], [c, FLOOR + 0.905, cz + 0.02], 0.01);
    const n = Math.max(1, Math.round(w / 0.55));
    for (let i = 0; i < n; i++) {
      const x = x0 + (w * (i + 0.5)) / n;
      kit.soft(m.sage, [w / n - 0.05, 0.5, 0.03], [x, FLOOR + 0.38, cz + 0.3], 0.008).soft(m.sage, [w / n - 0.05, 0.16, 0.03], [x, FLOOR + 0.75, cz + 0.3], 0.008);
      kit.rod(m.brass, 0.012, 0.012, 0.1, [x, FLOOR + 0.75, cz + 0.335], [0, 0, Math.PI / 2], 6).ball(m.brass, 0.016, [x + w / n / 2 - 0.09, FLOOR + 0.55, cz + 0.33], 8);
    }
  };
  run(-3.6, -2.05);
  run(-1.1, 3.5);
  kit.box(m.tile, [7.1, 0.55, 0.02], [-0.05, FLOOR + 1.2, -D + 0.215]);
  // Range and hood
  kit.at([-1.57, FLOOR, cz]);
  kit.soft(m.enamel, [0.9, 0.9, 0.62], [0, 0.46, 0], 0.03).box(m.iron, [0.88, 0.03, 0.6], [0, 0.92, 0]).box(m.iron, [0.56, 0.3, 0.02], [0, 0.45, 0.315]);
  kit.rod(m.steel, 0.014, 0.014, 0.7, [0, 0.7, 0.36], [0, 0, Math.PI / 2], 8);
  for (let i = 0; i < 5; i++) kit.rod(m.iron, 0.022, 0.022, 0.03, [-0.32 + i * 0.16, 0.81, 0.32], [Math.PI / 2, 0, 0], 10);
  kit.rod(m.steel, 0.12, 0.13, 0.13, [0.2, 1.0, -0.08]).ball(m.steel, 0.115, [0.2, 1.05, -0.08]).rod(m.iron, 0.02, 0.02, 0.05, [0.2, 1.18, -0.08], undefined, 8);
  kit.box(m.wood, [1.05, 0.14, 0.52], [0, 1.72, 0.0]).box(m.kitchenWall, [0.86, 0.95, 0.42], [0, 2.26, -0.06]);
  // Farmhouse sink and tap
  kit.at([0.8, FLOOR, cz]);
  kit.soft(m.enamel, [0.86, 0.28, 0.62], [0, 0.8, 0.06], 0.03).box(m.iron, [0.72, 0.01, 0.42], [0, 0.942, 0.02]);
  kit.rod(m.brass, 0.018, 0.02, 0.32, [0, 1.08, -0.22]).add(m.brass, new TorusGeometry(0.09, 0.015, 8, 14, Math.PI), [0, 1.24, -0.13], [0, Math.PI / 2, 0]);
  // Open shelves with dishes, either side of the window
  for (const [x, w] of [[-2.85, 1.4], [2.85, 1.45]] as const) {
    for (const y of [1.55, 2.0]) {
      kit.at([x, FLOOR + y, -D + 0.38]);
      kit.box(m.paleWood, [w, 0.045, 0.28], [0, 0, 0]);
      for (const s of [-1, 1]) kit.box(m.iron, [0.02, 0.18, 0.2], [s * (w / 2 - 0.12), -0.1, -0.03]);
      for (let i = 0; i < 7; i++) {
        const px = -w / 2 + 0.14 + i * ((w - 0.28) / 6);
        const kind = (i + (y > 1.8 ? 1 : 0)) % 3;
        if (kind === 0) for (let k = 0; k < 5; k++) kit.rod(m.enamel, 0.085, 0.05, 0.014, [px, 0.035 + k * 0.017, 0], undefined, 18);
        else if (kind === 1) kit.rod(m.enamel, 0.045, 0.038, 0.095, [px, 0.07, 0]);
        else kit.rod(i % 2 ? m.clay : m.sage, 0.055, 0.055, 0.17, [px, 0.107, 0]).rod(m.wood, 0.058, 0.058, 0.02, [px, 0.2, 0]);
      }
    }
  }
  // Fridge
  kit.at([4.35, FLOOR, -D + 0.62]);
  kit.soft(m.enamel, [0.82, 1.75, 0.74], [0, 0.9, 0], 0.12).box(m.steel, [0.025, 0.3, 0.05], [-0.32, 1.05, 0.4]).box(m.steel, [0.82, 0.012, 0.75], [0, 1.28, 0.005]);

  // The kitchen table
  const tz = -2.75;
  kit.at([0.8, FLOOR, tz]);
  kit.soft(m.wood, [2.15, 0.055, 1.02], [0, 0.755, 0], 0.012);
  kit.box(m.paleWood, [1.95, 0.1, 0.82], [0, 0.68, 0]);
  for (const x of [-0.94, 0.94]) for (const z of [-0.4, 0.4]) kit.rod(m.paleWood, 0.05, 0.034, 0.7, [x, 0.36, z]);
  const chair = (x: number, z: number, turn: number) => {
    kit.at([0.8 + x, FLOOR, tz + z], turn);
    kit.soft(m.darkWood, [0.44, 0.04, 0.42], [0, 0.45, 0], 0.012);
    for (const s of [-1, 1]) {
      kit.rod(m.darkWood, 0.02, 0.016, 0.45, [s * 0.18, 0.22, 0.17], undefined, 8).rod(m.darkWood, 0.022, 0.016, 1.0, [s * 0.18, 0.49, -0.19], [-0.07, 0, 0], 8);
    }
    for (const y of [0.68, 0.81, 0.94]) kit.box(m.darkWood, [0.4, 0.065, 0.02], [0, y, -0.205 - (y - 0.5) * 0.07], [-0.07, 0, 0]);
  };
  chair(-0.5, -0.72, 0);
  chair(0.5, -0.72, 0);
  chair(-1.35, 0.02, Math.PI / 2 - 0.1);
  chair(1.38, -0.05, -Math.PI / 2 + 0.15);
  // On the table: notepad, pen, mug, telephone, apples
  const top = FLOOR + 0.783;
  kit.at([NOTEPAD.x, top, NOTEPAD.z]);
  kit.box(m.cream, [0.3, 0.014, 0.42], [0, 0.006, 0]);
  kit.rod(m.iron, 0.006, 0.006, 0.15, [0.215, 0.007, 0.02], [Math.PI / 2, 0, 0.35], 8);
  kit.at([0.8 - 0.42, top, -2.62]);
  kit.rod(m.enamel, 0.05, 0.043, 0.105, [0, 0.053, 0]).rod(m.darkWood, 0.043, 0.043, 0.004, [0, 0.1, 0]).add(m.enamel, new TorusGeometry(0.03, 0.008, 8, 14), [-0.062, 0.055, 0]);
  kit.at([0.8 + 0.5, top, -2.6], -0.35);
  kit.soft(m.iron, [0.24, 0.07, 0.2], [0, 0.04, 0], 0.03).rod(m.iron, 0.05, 0.085, 0.07, [0, 0.1, -0.02]);
  kit.rod(m.enamel, 0.058, 0.058, 0.012, [0, 0.092, 0.062], [0.75, 0, 0], 20).rod(m.iron, 0.016, 0.016, 0.24, [0, 0.165, -0.03], [0, 0, Math.PI / 2], 10);
  for (const s of [-1, 1]) kit.rod(m.iron, 0.034, 0.03, 0.04, [s * 0.115, 0.148, -0.03]);
  kit.at([0.78, top, -3.0]);
  kit.add(m.clay, new LatheGeometry([new Vector2(0.06, 0), new Vector2(0.15, 0.05), new Vector2(0.18, 0.09), new Vector2(0.17, 0.09), new Vector2(0.13, 0.05), new Vector2(0, 0.02)], 24));
  for (const [x, y, z] of [[-0.07, 0.09, 0.02], [0.06, 0.09, 0.05], [0.01, 0.09, -0.07], [0, 0.155, 0]] as const) kit.ball(m.apple, 0.052, [x, y, z]);
  // Pendant
  kit.at([0.8, 0, -2.95]);
  kit.rod(m.iron, 0.006, 0.006, 0.75, [0, CEIL - 0.37, 0], undefined, 6);
  kit.at();
  kit.build(house);

  // ---- Pieces with their own artwork
  const plane = (w: number, h: number, t: Texture, p: [number, number, number], r: [number, number, number]) => {
    t.repeat.set(1, 1);
    const mesh = new Mesh(new PlaneGeometry(w, h), std({ map: t }));
    mesh.position.set(...p);
    mesh.rotation.set(...r);
    mesh.receiveShadow = true;
    house.add(mesh);
    return mesh;
  };
  plane(3.7, 2.6, tex.rug(), [-1.1, FLOOR + 0.008, 1.9], [-Math.PI / 2, 0, Math.PI / 2]);
  plane(0.29, 0.405, tex.notepaper(), [NOTEPAD.x, top + 0.0145, NOTEPAD.z], [-Math.PI / 2, 0, 0]);
  const pendant = new Mesh(new LatheGeometry([new Vector2(0.05, 0.2), new Vector2(0.11, 0.17), new Vector2(0.24, 0.0)], 28), std({ color: "#24332c", roughness: 0.4, metalness: 0.4, side: DoubleSide }));
  pendant.position.set(0.8, CEIL - 0.93, -2.95);
  house.add(pendant);

  // Soft contact shadows under the furniture
  const soft = new MeshBasicMaterial({ map: tex.glow(), color: 0x000000, transparent: true, opacity: 0.6, depthWrite: false });
  soft.map!.repeat.set(1, 1);
  for (const [x, z, w, d] of [[2.35, 1.9, 1.7, 3.3], [-1.35, 1.9, 1.5, 2.1], [0.8, -2.75, 3.6, 2.4], [-5, 1.9, 1.4, 3.8], [-2.75, 4.05, 1.6, 1.6], [4.45, 0.2, 1.8, 1.5]] as const) {
    const s = new Mesh(new PlaneGeometry(w, d), soft);
    s.rotation.x = -Math.PI / 2;
    s.position.set(x, FLOOR + 0.012, z);
    house.add(s);
  }

  // ---- Front doors, hinged at the sides and swinging inward
  const doors = [-1, 1].map((s) => {
    const hinge = new Group();
    hinge.position.set(s * 0.95, FLOOR, D - 0.1);
    const d = new Kit();
    const c = -s * 0.475;
    const paintedDoor = std({ color: "#7d2018", roughness: 0.5 });
    // Rails around a tall glass light above a panel
    d.box(paintedDoor, [0.94, 0.9, 0.05], [c, 0.45, 0]).box(paintedDoor, [0.94, 0.16, 0.05], [c, 2.21, 0]);
    for (const e of [-1, 1]) d.box(paintedDoor, [0.15, 1.3, 0.05], [c + e * 0.395, 1.5, 0]);
    d.box(paintedDoor, [0.94, 0.14, 0.05], [c, 0.94, 0]);
    for (const z of [-0.03, 0.03]) d.soft(paintedDoor, [0.62, 0.5, 0.02], [c, 0.48, z], 0.008);
    d.box(paintedDoor, [0.03, 1.2, 0.03], [c, 1.57, 0]).box(paintedDoor, [0.66, 0.03, 0.03], [c, 1.57, 0]);
    for (const z of [-0.06, 0.06]) d.ball(m.brass, 0.036, [-s * 0.87, 1.03, z]);
    d.build(hinge);
    const g = new PlaneGeometry(0.66, 1.2).translate(c, 1.57, 0);
    hinge.add(new Mesh(g, litMaterial));
    house.add(hinge);
    return { hinge, s };
  });

  // ---- The TV picture
  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = 1280;
  screenCanvas.height = 720;
  const picture = new CanvasTexture(screenCanvas);
  picture.colorSpace = "srgb";
  picture.anisotropy = 8;
  const drawPicture = (portrait?: HTMLImageElement) => {
    const g = screenCanvas.getContext("2d")!;
    const bg = g.createRadialGradient(880, 430, 40, 880, 430, 900);
    bg.addColorStop(0, "#9b3018");
    bg.addColorStop(0.55, "#2a0f0a");
    bg.addColorStop(1, "#0a0a0b");
    g.fillStyle = bg;
    g.fillRect(0, 0, 1280, 720);
    if (portrait) {
      const h = 690;
      const w = (h * portrait.naturalWidth) / portrait.naturalHeight;
      g.drawImage(portrait, 890 - w / 2, 720 - h, w, h);
    }
    picture.needsUpdate = true;
  };
  drawPicture();
  const portrait = new Image();
  portrait.onload = () => drawPicture(portrait);
  portrait.src = "/images/brand/brent-koelen-cutout.webp";
  const screen = new Mesh(new PlaneGeometry(TV.w, TV.h), new MeshBasicMaterial({ map: picture, toneMapped: false }));
  screen.position.set(TV.x, TV.y, TV.z);
  screen.rotation.y = Math.PI / 2;
  house.add(screen);

  // ---- Light
  const lamp = (hex: string, power: number, reach: number, p: [number, number, number], shadow = false) => {
    const l = new PointLight(hex, power, reach, 1.9);
    l.position.set(...p);
    if (shadow && !small) {
      l.castShadow = true;
      l.shadow.mapSize.set(1024, 1024);
      l.shadow.bias = -0.002;
      l.shadow.radius = 5;
    }
    house.add(l);
    return l;
  };
  const lights = {
    porch: lamp("#ffb163", 9, 11, [0, 3.0, D + 1.5]),
    living: lamp("#ffc58a", 15, 11, [0.6, CEIL - 0.45, 2.7], true),
    lamp: lamp("#ffa455", 5, 6, [-W + 0.75, FLOOR + 1.55, 0.15]),
    kitchen: lamp("#ffcf96", 13, 9, [0.8, CEIL - 0.95, -2.95], true),
    stove: lamp("#ff6a24", 5, 5, [4.35, FLOOR + 0.6, 0.75]),
    tv: lamp("#ff8a63", 2.4, 5, [TV.x + 0.9, TV.y, TV.z]),
  };
  const glowMap = tex.glow();
  glowMap.repeat.set(1, 1);
  const halo = (hex: string, size: number, p: [number, number, number], opacity: number) => {
    const s = new Sprite(new SpriteMaterial({ map: glowMap, color: hex, blending: AdditiveBlending, transparent: true, opacity, depthWrite: false }));
    s.position.set(...p);
    s.scale.setScalar(size);
    house.add(s);
    return s;
  };
  halo("#ff9d4a", 2.6, [0, 3.05, D + 1.55], 0.75);
  halo("#ff9d4a", 1.2, [0.8, CEIL - 0.93, -2.95], 0.5);
  halo("#ff9440", 1.3, [-W + 0.6, FLOOR + 1.55, 0.05], 0.4);
  // Porch lantern
  const lantern = new Kit();
  lantern.rod(m.iron, 0.01, 0.01, 0.2, [0, 3.33, D + 1.5]).box(m.iron, [0.18, 0.03, 0.18], [0, 3.22, D + 1.5]).box(m.bulb, [0.11, 0.2, 0.11], [0, 3.1, D + 1.5]).box(m.iron, [0.15, 0.02, 0.15], [0, 2.99, D + 1.5]);
  lantern.ball(m.bulb, 0.055, [0.8, CEIL - 0.92, -2.95]);
  lantern.build(house, false);

  return {
    house,
    setDoors(open: number) {
      for (const { hinge, s } of doors) hinge.rotation.y = s * open * 1.75;
    },
    update(time: number) {
      const f = 0.86 + 0.14 * Math.sin(time * 9) * Math.sin(time * 5.3 + 1) + 0.07 * Math.sin(time * 23);
      lights.stove.intensity = 5 * f;
      (m.ember as MeshBasicMaterial).color.setRGB(3 * f, 0.95 * f, 0.22 * f);
    },
  };
}
