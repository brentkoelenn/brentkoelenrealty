import {
  BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, Euler, Material, Matrix4, Mesh, Object3D,
  Quaternion, SphereGeometry, Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

type V3 = [number, number, number];
export type Hole = { x0: number; x1: number; y0: number; y1: number };

// Collects hundreds of small parts and merges them into one mesh per material,
// which keeps the scene light enough for phones.
export class Kit {
  private parts = new Map<Material, BufferGeometry[]>();
  private frame = new Matrix4();

  // Following parts are placed relative to this position and turn.
  at(position: V3 = [0, 0, 0], turn = 0) {
    this.frame.compose(new Vector3(...position), new Quaternion().setFromEuler(new Euler(0, turn, 0)), new Vector3(1, 1, 1));
    return this;
  }

  add(material: Material, geometry: BufferGeometry, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], keepUv = false) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    for (const name of Object.keys(g.attributes)) if (!["position", "normal", "uv"].includes(name)) g.deleteAttribute(name);
    const local = new Matrix4().compose(new Vector3(...p), new Quaternion().setFromEuler(new Euler(...r)), new Vector3(1, 1, 1));
    if (!keepUv) metreUvs(g);
    g.applyMatrix4(local).applyMatrix4(this.frame);
    if (!this.parts.has(material)) this.parts.set(material, []);
    this.parts.get(material)!.push(g);
    return this;
  }
  box(m: Material, size: V3, p: V3, r?: V3) {
    return this.add(m, new BoxGeometry(...size), p, r);
  }
  soft(m: Material, size: V3, p: V3, radius = 0.04, r?: V3) {
    return this.add(m, new RoundedBoxGeometry(...size, 3, Math.min(radius, Math.min(...size) / 2 - 0.001)), p, r);
  }
  rod(m: Material, r0: number, r1: number, h: number, p: V3, r?: V3, sides = 12) {
    return this.add(m, new CylinderGeometry(r0, r1, h, sides), p, r);
  }
  ball(m: Material, radius: number, p: V3, sides = 14) {
    return this.add(m, new SphereGeometry(radius, sides, sides), p);
  }

  // A wall with real openings. axis "x" runs left to right, "z" front to back;
  // hole x values are along the wall.
  wall(m: Material, axis: "x" | "z", from: number, to: number, y0: number, y1: number, at: number, depth: number, holes: Hole[] = []) {
    const xs = [...new Set([from, to, ...holes.flatMap((h) => [h.x0, h.x1])])].sort((a, b) => a - b);
    const ys = [...new Set([y0, y1, ...holes.flatMap((h) => [h.y0, h.y1])])].sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i++)
      for (let j = 0; j < ys.length - 1; j++) {
        const cx = (xs[i] + xs[i + 1]) / 2;
        const cy = (ys[j] + ys[j + 1]) / 2;
        if (cy < y0 || cy > y1 || holes.some((h) => cx > h.x0 && cx < h.x1 && cy > h.y0 && cy < h.y1)) continue;
        const w = xs[i + 1] - xs[i];
        const h = ys[j + 1] - ys[j];
        const g = new BoxGeometry(axis === "x" ? w : depth, h, axis === "x" ? depth : w);
        const p: V3 = axis === "x" ? [cx, cy, at] : [at, cy, cx];
        g.translate(...p);
        metreUvs(g);
        this.add(m, g, [0, 0, 0], [0, 0, 0], true);
      }
    return this;
  }

  build(parent: Object3D, shadows = true) {
    for (const [material, list] of this.parts) {
      const mesh = new Mesh(mergeGeometries(list), material);
      mesh.castShadow = mesh.receiveShadow = shadows;
      parent.add(mesh);
      list.forEach((g) => g.dispose());
    }
    this.parts.clear();
  }
}

// Texture coordinates in metres, so every surface shows its texture at true size.
function metreUvs(g: BufferGeometry) {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i));
    const ny = Math.abs(n.getY(i));
    const nz = Math.abs(n.getZ(i));
    const [u, v] = ny >= nx && ny >= nz ? [p.getX(i), p.getZ(i)] : nx > nz ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  g.setAttribute("uv", new BufferAttribute(uv, 2));
}
