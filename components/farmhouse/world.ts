import {
  ACESFilmicToneMapping, AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DirectionalLight,
  DoubleSide, FogExp2, HemisphereLight, InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Object3D, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, Points, PointsMaterial, Quaternion, Scene, ShaderMaterial, SphereGeometry, Sprite, SpriteMaterial,
  Vector3, WebGLRenderer,
} from "three";
import { createHerd } from "./cows";
import { createHouse } from "./house";
import { Kit } from "./kit";
import { BEATS, cameraPath, ramp, TV } from "./path";
import * as tex from "./textures";
import { rand, resetRandom } from "./textures";


const ground = (x: number, z: number) => {
  const away = ramp(9, 26, Math.hypot(x, z * 0.9));
  return away * (Math.sin(x * 0.09 + 1) * 0.45 + Math.cos(z * 0.075) * 0.4 + Math.sin((x + z) * 0.045) * 0.5 - 0.25);
};

export type World = {
  resize: (width: number, height: number, pixelRatio: number) => void;
  // Draws one frame and reports where the TV picture is on screen.
  render: (progress: number, dt: number) => { left: number; top: number; width: number; height: number };
  dispose: () => void;
};

export function createWorld(canvas: HTMLCanvasElement, small: boolean): World {
  resetRandom();
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new Scene();
  scene.fog = new FogExp2(new Color("#170705"), 0.0125);
  const camera = new PerspectiveCamera(40, 1, 0.05, 400);

  // ---- Sky: black overhead, embers on the horizon, a few stars
  const sky = new Mesh(
    new SphereGeometry(300, 32, 24),
    new ShaderMaterial({
      side: BackSide, depthWrite: false, fog: false, uniforms: { uTime: { value: 0 } },
      vertexShader: "varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
      fragmentShader: `varying vec3 d; uniform float uTime;
        float h(vec3 p){ p = fract(p*vec3(.1031,.11369,.13787)); p += dot(p,p.yzx+19.19); return fract((p.x+p.y)*p.z); }
        void main(){
          vec3 n = normalize(d); float up = max(n.y, 0.);
          float back = .5 - .5*n.z; float side = exp(-pow((n.x + .32)*1.25, 2.));
          vec3 c = vec3(.006,.007,.011);
          c += vec3(.42,.055,.018) * exp(-up*10.5) * (.12 + .95*back*(.35+.75*side));
          c += vec3(.95,.3,.07) * exp(-up*20.) * back * side * .55;
          c += vec3(.011,.0035,.005) * exp(-up*3.2) * back;
          float band = sin(n.x*9. + n.y*46. + sin(n.x*5.)*2.) * sin(n.x*4. - n.y*21.);
          c *= 1. - .34*smoothstep(.1,.9,band)*smoothstep(.02,.1,up)*smoothstep(.42,.16,up);
          vec3 g = n*170.; float r = h(floor(g)); float s = step(.9965, r)*smoothstep(.55,.05,length(fract(g)-.5));
          c += s*smoothstep(.16,.5,up)*(.6+.4*sin(uTime*2.+r*900.))*.9;
          gl_FragColor = vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  );
  scene.add(sky);

  // ---- Light from outside
  scene.add(new HemisphereLight("#5a3a3a", "#120d0a", 0.55));
  const sun = (hex: string, power: number, p: [number, number, number], reach: number) => {
    const l = new DirectionalLight(hex, power);
    l.position.set(...p);
    l.castShadow = true;
    l.shadow.mapSize.setScalar(small ? 1024 : 2048);
    Object.assign(l.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 90 });
    l.shadow.bias = -0.0008;
    l.shadow.normalBias = 0.04;
    scene.add(l);
  };
  sun("#8fa6cc", 0.75, [-22, 24, 26], 16); // moonlight on the front
  sun("#ff6a2e", 1.7, [-14, 7, -40], 22); // the last of the sunset, from behind

  // ---- Ground
  const land = new PlaneGeometry(260, 260, 130, 130).rotateX(-Math.PI / 2);
  const lp = land.attributes.position;
  const luv = land.attributes.uv;
  for (let i = 0; i < lp.count; i++) {
    lp.setY(i, ground(lp.getX(i), lp.getZ(i)));
    luv.setXY(i, lp.getX(i), lp.getZ(i));
  }
  land.computeVertexNormals();
  const field = new Mesh(land, new MeshStandardMaterial({ map: tex.grass(), roughness: 1 }));
  field.receiveShadow = true;
  scene.add(field);

  const kit = new Kit();
  const gravel = new MeshStandardMaterial({ map: tex.plaster("#6b6053"), roughness: 1 });
  const lane = new PlaneGeometry(2.1, 26, 6, 40).rotateX(-Math.PI / 2);
  const pp = lane.attributes.position;
  for (let i = 0; i < pp.count; i++) {
    const z = pp.getZ(i) + 21.6;
    const x = pp.getX(i) * (1 + Math.sin(z * 1.7) * 0.08) - Math.pow(Math.max(0, z - 10) / 15, 2) * 5;
    pp.setXYZ(i, x, ground(x, z) + 0.025, z);
  }
  lane.computeVertexNormals();
  kit.add(gravel, lane);

  // Split-rail fence
  const rail = new MeshStandardMaterial({ map: tex.wood("#5d5145"), roughness: 1 });
  for (const [a, b] of [[-34, -6.2], [6.2, 34]]) {
    for (let x = a; x < b; x += 2.6) {
      const y = ground(x, -7);
      kit.box(rail, [0.14, 1.1, 0.14], [x, y + 0.5, -6.6], [rand(-0.05, 0.05), 0, rand(-0.05, 0.05)]);
      for (const h of [0.32, 0.62, 0.92]) kit.box(rail, [2.75, 0.1, 0.07], [x + 1.3, (y + ground(x + 2.6, -7)) / 2 + h, -6.6 + (h === 0.62 ? 0.07 : -0.05)], [0, 0, rand(-0.02, 0.02)]);
    }
  }

  // Barn and silo
  const barnT = tex.boards("#6e2318", 9, 1.8);
  const barn = new MeshStandardMaterial({ map: barnT, roughness: 1 });
  const tin = new MeshStandardMaterial({ map: tex.boards("#5c5653", 8, 2.4, 0.35), roughness: 0.6, metalness: 0.4 });
  const stone = new MeshStandardMaterial({ map: tex.plaster("#77706a"), roughness: 1 });
  kit.at([17, ground(17, -31), -31], -0.42);
  kit.box(barn, [14, 6.4, 9], [0, 3.2, 0]).box(stone, [14.2, 1.3, 9.2], [0, 0.4, 0]);
  for (const s of [-1, 1]) {
    kit.box(tin, [14.8, 0.14, 3.5], [0, 7.6, s * 3.75], [s * 1.0, 0, 0]).box(tin, [14.8, 0.14, 3.5], [0, 9.55, s * 1.45], [s * 0.42, 0, 0]);
    kit.box(barn, [0.2, 3.6, 5.4], [s * 6.9, 8, 0]).box(barn, [0.2, 2.4, 7.6], [s * 6.9, 7.2, 0]);
  }
  kit.box(stone, [3.2, 3.6, 0.1], [-1, 2.7, 4.56]);
  kit.at([26.5, ground(26.5, -31), -30]);
  kit.rod(stone, 2.1, 2.1, 12, [0, 6, 0], undefined, 24).add(tin, new SphereGeometry(2.12, 20, 10, 0, 6.3, 0, 1.57), [0, 12, 0]);
  kit.at();

  // Bare trees against the sky
  const bark = new MeshStandardMaterial({ color: "#1d1511", roughness: 1 });
  const grow = (p: Vector3, dir: Vector3, len: number, r: number, depth: number) => {
    const end = p.clone().addScaledVector(dir, len);
    const g = new CylinderGeometry(r * 0.68, r, len, depth > 3 ? 8 : 5, 1);
    g.applyMatrix4(new Matrix4().compose(p.clone().lerp(end, 0.5), new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir), new Vector3(1, 1, 1)));
    kit.add(bark, g);
    if (!depth) return;
    const kids = depth > 4 ? 3 : 2 + (rand() > 0.55 ? 1 : 0);
    for (let i = 0; i < kids; i++) {
      const next = dir.clone().add(new Vector3(rand(-0.72, 0.72), rand(-0.12, 0.42), rand(-0.72, 0.72))).normalize();
      grow(end, next, len * rand(0.66, 0.84), r * 0.64, depth - 1);
    }
  };
  for (const [x, z, h] of [[-21, -4, 2.8], [10.8, 1.2, 2.5], [-31, -24, 2.9]] as const) grow(new Vector3(x, ground(x, z) - 0.1, z), new Vector3(rand(-0.06, 0.06), 1, 0).normalize(), h, 0.32, small ? 5 : 6);
  kit.build(scene);

  // A distant bush line
  const bush = new MeshStandardMaterial({ color: "#070405", roughness: 1 });
  const trees = new InstancedMesh(new SphereGeometry(1, 9, 7), bush, 620);
  const o = new Object3D();
  for (let i = 0; i < 620; i++) {
    const a = -Math.PI * rand(0.02, 0.98);
    const d = rand(78, 104);
    o.position.set(Math.cos(a) * d, rand(-1, 1.2), Math.sin(a) * d);
    o.scale.set(rand(1, 2.7), rand(1.6, 5), rand(1, 2.7));
    o.updateMatrix();
    trees.setMatrixAt(i, o.matrix);
  }
  scene.add(trees);

  // ---- Grass that moves in the wind
  const blade = new BufferGeometry();
  const bp: number[] = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const [cx, cz] = [Math.cos(a) * 0.05, Math.sin(a) * 0.05];
    const [wx, wz] = [Math.sin(a) * 0.013, -Math.cos(a) * 0.013];
    bp.push(cx - wx, 0, cz - wz, cx + wx, 0, cz + wz, cx * 2.4, 0.2 + (i % 3) * 0.07, cz * 2.4);
  }
  blade.setAttribute("position", new BufferAttribute(new Float32Array(bp), 3));
  blade.setAttribute("normal", new BufferAttribute(new Float32Array(bp.map((_, i) => (i % 3 === 1 ? 1 : 0))), 3));
  const blades = new MeshStandardMaterial({ color: "#5b6334", roughness: 1, side: DoubleSide });
  const wind = { value: 0 };
  blades.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind;
    s.vertexShader = `uniform float uWind;\n${s.vertexShader}`.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       vec4 root = instanceMatrix * vec4(0.,0.,0.,1.);
       transformed.x += transformed.y * .42 * sin(uWind*1.7 + root.x*.7 + root.z*.45);`
    );
  };
  const count = small ? 5200 : 15000;
  const lawn = new InstancedMesh(blade, blades, count);
  let placed = 0;
  while (placed < count) {
    const z = rand(-7, 31);
    const x = rand(-20, 17);
    if (Math.abs(x) < 6 && z < 8.6) continue;
    const laneX = -Math.pow(Math.max(0, z - 10) / 15, 2) * 5;
    if (z > 8 && Math.abs(x - laneX) < 1.05 + rand(0, 0.25)) continue;
    o.position.set(x, ground(x, z), z);
    o.rotation.set(0, rand(0, 6), 0);
    o.scale.setScalar(rand(0.6, 1.5) * (Math.abs(z + 7) < 0.6 || Math.abs(x) < 7 ? 1.25 : 1));
    o.updateMatrix();
    lawn.setMatrixAt(placed++, o.matrix);
  }
  lawn.receiveShadow = true;
  scene.add(lawn);

  // ---- Fireflies and chimney smoke
  const flies = new BufferGeometry();
  const fp = new Float32Array(60 * 3);
  for (let i = 0; i < 60; i++) fp.set([rand(-16, 14), rand(0.4, 2.6), rand(-6, 20)], i * 3);
  const base = fp.slice();
  flies.setAttribute("position", new BufferAttribute(fp, 3));
  const dotMap = tex.glow();
  dotMap.repeat.set(1, 1);
  const flyMaterial = new PointsMaterial({ map: dotMap, color: "#ffc55e", size: 0.17, transparent: true, blending: AdditiveBlending, depthWrite: false });
  scene.add(new Points(flies, flyMaterial));
  const smoke = Array.from({ length: 9 }, () => {
    const s = new Sprite(new SpriteMaterial({ map: dotMap, color: "#8a5a4a", transparent: true, depthWrite: false, opacity: 0 }));
    scene.add(s);
    return s;
  });

  const home = createHouse(small);
  scene.add(home.house);
  const { herd, update: moveHerd } = createHerd(ground);
  scene.add(herd);

  home.setDoors(0);
  scene.updateMatrixWorld(true);
  renderer.shadowMap.needsUpdate = true;

  // ---- Camera
  let size = { w: 1, h: 1 };
  let path = cameraPath(40, 1);
  const look = new Vector3();
  const corner = new Vector3();
  let time = 0;

  return {
    resize(width, height, pixelRatio) {
      size = { w: width, h: height };
      const aspect = width / height;
      camera.fov = aspect < 0.85 ? 56 : aspect < 1.3 ? 48 : 40;
      camera.aspect = aspect;
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height, false);
      path = cameraPath(camera.fov, aspect);
    },
    render(progress, dt) {
      time += dt;
      path(progress, camera.position, look);
      // A breath of handheld movement outside, gone by the time you are indoors
      const sway = 1 - ramp(0.1, 0.3, progress);
      camera.position.x += Math.sin(time * 0.33) * 0.12 * sway;
      camera.position.y += Math.sin(time * 0.47) * 0.05 * sway;
      camera.lookAt(look);
      // Make room for the headline at the start
      const room = 1 - ramp(0.03, 0.2, progress);
      const portrait = size.w / size.h < 0.85;
      // Centre the TV below the menu bar, not behind it.
      const atTv = ramp(0.55, BEATS.tvLock, progress) * (1 - ramp(BEATS.tvLeave, 0.82, progress));
      camera.setViewOffset(size.w, size.h, portrait ? 0 : -size.w * 0.17 * room, size.h * (portrait ? 0.2 : 0.13) * room - 40 * atTv, size.w, size.h);
      camera.updateProjectionMatrix();

      home.setDoors(ramp(BEATS.doors[0], BEATS.doors[1], progress));
      home.update(time);
      moveHerd(dt, time);
      wind.value = time;
      (sky.material as ShaderMaterial).uniforms.uTime.value = time;
      for (let i = 0; i < 60; i++) {
        fp[i * 3] = base[i * 3] + Math.sin(time * 0.4 + i) * 0.8;
        fp[i * 3 + 1] = base[i * 3 + 1] + Math.sin(time * 0.7 + i * 2) * 0.35;
      }
      flies.attributes.position.needsUpdate = true;
      flyMaterial.opacity = (0.55 + 0.35 * Math.sin(time * 1.8)) * (1 - ramp(0.2, 0.32, progress));
      smoke.forEach((s, i) => {
        const t = (time * 0.085 + i / smoke.length) % 1;
        s.position.set(4.5 + t * 3.4 + Math.sin(time * 0.5 + i) * 0.2, 9.9 + t * 5, -t * 1.5);
        s.scale.setScalar(0.7 + t * 3.4);
        s.material.opacity = 0.2 * Math.sin(Math.PI * t);
      });
      renderer.render(scene, camera);

      camera.updateMatrixWorld();
      corner.set(TV.x, TV.y + TV.h / 2, TV.z + TV.w / 2).project(camera);
      const [ax, ay] = [corner.x, corner.y];
      corner.set(TV.x, TV.y - TV.h / 2, TV.z - TV.w / 2).project(camera);
      const left = ((ax + 1) / 2) * size.w;
      const top = ((1 - ay) / 2) * size.h;
      return { left, top, width: ((corner.x + 1) / 2) * size.w - left, height: ((1 - corner.y) / 2) * size.h - top };
    },
    dispose() {
      scene.traverse((obj) => {
        const mesh = obj as Mesh;
        mesh.geometry?.dispose();
        for (const mat of [mesh.material].flat()) {
          if (!mat) continue;
          (mat as MeshStandardMaterial).map?.dispose();
          mat.dispose();
        }
      });
      renderer.dispose();
    },
  };
}
