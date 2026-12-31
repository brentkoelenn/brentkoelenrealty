import {
  BufferAttribute, BufferGeometry, Color, CylinderGeometry, Group, Mesh, MeshStandardMaterial, SphereGeometry,
} from "three";
import { rand } from "./textures";

// Cows are sculpted from blended shapes, then walk around on their own whether
// or not anyone is scrolling.

type P3 = [number, number, number];
type Blob = { a: P3; b: P3; r0: number; r1: number };

const blend = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

function distance(blobs: Blob[], x: number, y: number, z: number) {
  let d = 9;
  for (const { a, b, r0, r1 } of blobs) {
    const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
    const len = bx * bx + by * by + bz * bz;
    const t = len ? Math.max(0, Math.min(1, ((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / len)) : 0;
    const e = Math.hypot(x - a[0] - bx * t, y - a[1] - by * t, z - a[2] - bz * t) - (r0 + (r1 - r0) * t);
    d = blend(d, e, 0.16);
  }
  return d;
}

// Naive surface nets: turns the blended shapes into a smooth mesh.
function sculpt(blobs: Blob[], min: P3, max: P3, cell: number) {
  const n = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / cell) + 1);
  const at = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k);
  const field = new Float32Array(n[0] * n[1] * n[2]);
  for (let k = 0; k < n[2]; k++)
    for (let j = 0; j < n[1]; j++)
      for (let i = 0; i < n[0]; i++)
        field[at(i, j, k)] = distance(blobs, min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
  const id = new Int32Array(field.length).fill(-1);
  const pos: number[] = [];
  const nor: number[] = [];
  for (let k = 0; k < n[2] - 1; k++)
    for (let j = 0; j < n[1] - 1; j++)
      for (let i = 0; i < n[0] - 1; i++) {
        let sx = 0, sy = 0, sz = 0, hits = 0;
        const v = (a: number, b: number, c: number) => field[at(i + a, j + b, k + c)];
        const edge = (a: P3, b: P3) => {
          const u = v(...a), w = v(...b);
          if (u < 0 === w < 0) return;
          const t = u / (u - w);
          sx += a[0] + (b[0] - a[0]) * t;
          sy += a[1] + (b[1] - a[1]) * t;
          sz += a[2] + (b[2] - a[2]) * t;
          hits++;
        };
        for (const p of [0, 1]) for (const q of [0, 1]) {
          edge([0, p, q], [1, p, q]);
          edge([p, 0, q], [p, 1, q]);
          edge([p, q, 0], [p, q, 1]);
        }
        if (!hits) continue;
        id[at(i, j, k)] = pos.length / 3;
        const x = min[0] + (i + sx / hits) * cell, y = min[1] + (j + sy / hits) * cell, z = min[2] + (k + sz / hits) * cell;
        pos.push(x, y, z);
        const e = 0.01;
        const g = [
          distance(blobs, x + e, y, z) - distance(blobs, x - e, y, z),
          distance(blobs, x, y + e, z) - distance(blobs, x, y - e, z),
          distance(blobs, x, y, z + e) - distance(blobs, x, y, z - e),
        ];
        const l = Math.hypot(...g) || 1;
        nor.push(g[0] / l, g[1] / l, g[2] / l);
      }
  const index: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (Math.min(a, b, c, d) < 0) return;
    if (flip) index.push(a, c, b, a, d, c);
    else index.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < n[2] - 1; k++)
    for (let j = 1; j < n[1] - 1; j++)
      for (let i = 1; i < n[0] - 1; i++) {
        const s = field[at(i, j, k)] < 0;
        if (s !== field[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !s);
        if (s !== field[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !s);
        if (s !== field[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !s);
      }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  geo.setIndex(index);
  return geo;
}

const both = (b: Blob): Blob[] => [b, { ...b, a: [b.a[0], b.a[1], -b.a[2]], b: [b.b[0], b.b[1], -b.b[2]] }];

const BODY: Blob[] = [
  { a: [-0.6, 1.06, 0], b: [0.5, 1.03, 0], r0: 0.33, r1: 0.34 },
  { a: [-0.35, 0.92, 0], b: [0.25, 0.9, 0], r0: 0.33, r1: 0.32 },
  { a: [-0.7, 1.28, 0], b: [0.55, 1.27, 0], r0: 0.1, r1: 0.13 },
  { a: [0.62, 0.86, 0], b: [0.7, 1.12, 0], r0: 0.2, r1: 0.22 },
  { a: [-0.42, 0.66, 0], b: [-0.34, 0.68, 0], r0: 0.13, r1: 0.12 },
  ...both({ a: [-0.66, 1.05, 0.17], b: [-0.62, 0.72, 0.18], r0: 0.2, r1: 0.12 }),
  ...both({ a: [0.5, 1.0, 0.16], b: [0.5, 0.7, 0.17], r0: 0.18, r1: 0.1 }),
];
const HEAD: Blob[] = [
  { a: [-0.12, -0.1, 0], b: [0.32, 0.16, 0], r0: 0.24, r1: 0.14 },
  { a: [0.34, 0.2, 0], b: [0.66, 0.0, 0], r0: 0.13, r1: 0.085 },
  { a: [0.68, -0.03, 0], b: [0.72, -0.05, 0], r0: 0.09, r1: 0.085 },
  { a: [0.34, 0.27, 0], b: [0.4, 0.25, 0], r0: 0.09, r1: 0.09 },
];

function patches(geo: BufferGeometry, offset: number, brown: boolean, isHead: boolean) {
  const g = geo.clone();
  const p = g.attributes.position;
  const colours = new Float32Array(p.count * 3);
  const dark = new Color(brown ? "#7a3f20" : "#15120f");
  const light = new Color("#e9e1d3");
  const pink = new Color("#b98372");
  const c = new Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n =
      Math.sin(x * 3.1 + offset) * Math.cos(y * 3.4 + offset * 1.7) + Math.sin(z * 4.3 + x * 2.2 + offset * 2.3) * 0.7 + Math.cos(x * 6.1 - y * 2 + offset) * 0.35;
    if (isHead) c.copy(x > 0.62 ? pink : Math.abs(z) < 0.045 && x > 0.3 ? light : dark);
    else c.copy(y < 0.66 && x < -0.2 && Math.abs(z) < 0.12 ? pink : brown ? (y < 0.72 ? light : dark) : n > 0.05 && y > 0.62 ? dark : light);
    c.toArray(colours, i * 3);
  }
  g.setAttribute("color", new BufferAttribute(colours, 3));
  return g;
}

type Cow = {
  root: Group; head: Group; tail: Group; legs: { hip: Group; knee: Group; phase: number }[];
  heading: number; speed: number; pace: number; stride: number; goal: [number, number]; rest: number; graze: number;
  home: [number, number, number, number];
};

export function createHerd(ground: (x: number, z: number) => number) {
  const herd = new Group();
  const bodyGeo = sculpt(BODY, [-1.15, 0.4, -0.55], [1.1, 1.6, 0.55], 0.055);
  const headGeo = sculpt(HEAD, [-0.5, -0.45, -0.4], [0.95, 0.5, 0.4], 0.042);
  const hide = new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const lightLeg = new MeshStandardMaterial({ color: "#d8cfbf", roughness: 0.9 });
  const darkLeg = new MeshStandardMaterial({ color: "#6b381d", roughness: 0.9 });
  const horn = new MeshStandardMaterial({ color: "#1c1713", roughness: 0.7 });
  const thigh = new CylinderGeometry(0.105, 0.062, 0.42, 9).translate(0, -0.19, 0);
  const shin = new CylinderGeometry(0.058, 0.046, 0.36, 9).translate(0, -0.17, 0);
  const hoof = new CylinderGeometry(0.056, 0.072, 0.09, 9).translate(0, -0.385, 0);
  const ear = new SphereGeometry(0.1, 9, 7).scale(0.5, 0.42, 1.15);
  const tailRod = new CylinderGeometry(0.018, 0.012, 0.66, 6).translate(0, -0.33, 0);
  const tuft = new SphereGeometry(0.05, 7, 7).scale(1, 2.1, 1).translate(0, -0.7, 0);

  // Paddocks to either side of the house and behind it: [x0, x1, z0, z1]
  const paddocks: Cow["home"][] = [
    [-13, -8, -10, -8], [-17, -10, -11.5, -8.5], [-23, -13, -15, -9], [-16, -8, -18, -12],
    [7.5, 13, -10, -8], [9, 18, -15, -9], [-3, 5, -15, -9], [-19, -11, -10, -8],
  ];

  const cows: Cow[] = paddocks.map((home, i) => {
    const brown = i % 4 === 2;
    const root = new Group();
    const offset = i * 2.37 + 0.6;
    root.add(new Mesh(patches(bodyGeo, offset, brown, false), hide));
    const head = new Group();
    head.position.set(0.72, 1.2, 0);
    head.add(new Mesh(patches(headGeo, offset, brown, true), hide));
    for (const s of [-1, 1]) {
      const e = new Mesh(ear, brown ? darkLeg : horn);
      e.position.set(0.31, 0.25, s * 0.17);
      e.rotation.set(s * 0.25, s * -0.35, 0);
      head.add(e);
    }
    root.add(head);
    const legs = ([[0.5, 0.17, 0], [0.5, -0.17, 0.5], [-0.62, 0.18, 0.75], [-0.62, -0.18, 0.25]] as const).map(([x, z, phase]) => {
      const hip = new Group();
      hip.position.set(x, 0.8, z);
      hip.add(new Mesh(thigh, brown ? darkLeg : lightLeg));
      const knee = new Group();
      knee.position.y = -0.38;
      knee.add(new Mesh(shin, lightLeg), new Mesh(hoof, horn));
      hip.add(knee);
      root.add(hip);
      return { hip, knee, phase };
    });
    const tail = new Group();
    tail.position.set(-0.93, 1.22, 0);
    tail.add(new Mesh(tailRod, brown ? darkLeg : lightLeg), new Mesh(tuft, horn));
    root.add(tail);
    root.position.set(rand(home[0], home[1]), 0, rand(home[2], home[3]));
    root.scale.setScalar(rand(1.22, 1.42));
    root.traverse((o) => (o.castShadow = false));
    herd.add(root);
    const goal: [number, number] = [rand(home[0], home[1]), rand(home[2], home[3])];
    return {
      root, head, tail, legs, home, goal, pace: rand(0.5, 0.78), speed: 0.5, stride: rand(0, 1), rest: 0, graze: 0,
      heading: Math.atan2(-(goal[1] - root.position.z), goal[0] - root.position.x),
    };
  });

  const update = (dt: number, time: number) => {
    const resting = cows.filter((c) => c.rest > 0).length;
    let stillResting = resting;
    cows.forEach((c, i) => {
      const { root } = c;
      const dx = c.goal[0] - root.position.x;
      const dz = c.goal[1] - root.position.z;
      if (c.rest > 0) c.rest -= dt;
      else if (Math.hypot(dx, dz) < 0.7) {
        // Now and then one stops to graze, but most of the herd keeps moving.
        if (stillResting < 2 && rand() < 0.5) {
          c.rest = rand(3, 6);
          stillResting++;
        }
        c.goal = [rand(c.home[0], c.home[1]), rand(c.home[2], c.home[3])];
      }
      const walking = c.rest <= 0;
      c.speed += ((walking ? c.pace : 0) - c.speed) * Math.min(1, dt * 1.6);
      let turn = Math.atan2(-dz, dx) - c.heading;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      if (walking) c.heading += Math.max(-0.7, Math.min(0.7, turn)) * dt;
      root.position.x += Math.cos(c.heading) * c.speed * dt;
      root.position.z -= Math.sin(c.heading) * c.speed * dt;
      root.position.y = ground(root.position.x, root.position.z);
      root.rotation.y = c.heading;
      c.stride = (c.stride + (c.speed * dt) / 1.15) % 1;
      const swing = Math.min(1, c.speed / 0.5);
      for (const leg of c.legs) {
        const a = ((c.stride + leg.phase) % 1) * Math.PI * 2;
        leg.hip.rotation.z = Math.sin(a) * 0.36 * swing;
        leg.knee.rotation.z = -Math.max(0, Math.cos(a)) * 0.62 * swing;
      }
      c.graze += ((walking ? 0 : 1) - c.graze) * Math.min(1, dt * 1.1);
      c.head.rotation.z = -0.12 - c.graze * 1.05 + Math.sin(c.stride * Math.PI * 4) * 0.045 * swing + Math.sin(time * 3 + i) * 0.03 * c.graze;
      c.tail.rotation.x = Math.sin(time * 1.5 + i * 2) * 0.32;
      c.tail.rotation.z = -0.1;
    });
  };
  return { herd, update };
}
