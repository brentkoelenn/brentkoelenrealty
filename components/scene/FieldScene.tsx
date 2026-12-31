"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { SKY_VERT, SKY_FRAG, LAND_VERT, LAND_FRAG } from "./shaders";

// The site's backdrop: a flight over farm fields that moves as the page is
// scrolled, from before dawn at the top to sunrise at the bottom. Drawn with
// plain WebGL2, no libraries. Falls back to a still gradient without it.

const COLS = 140;
const ROWS = 180;

function compile(gl: WebGL2RenderingContext, vert: string, frag: string) {
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? "Scene failed to link");
  }
  return program;
}

export default function FieldScene() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const isHome = usePathname() === "/";

  useEffect(() => {
    const el = canvas.current;
    const gl = el?.getContext("webgl2", { antialias: true, powerPreference: "high-performance" });
    if (!el || !gl) return;

    let sky: WebGLProgram, land: WebGLProgram;
    try {
      sky = compile(gl, SKY_VERT, SKY_FRAG);
      land = compile(gl, LAND_VERT, LAND_FRAG);
    } catch (err) {
      console.error(err);
      return;
    }

    // A grid over the ground, denser near the camera.
    const points: number[] = [];
    for (let r = 0; r <= ROWS; r++) {
      const depth = Math.pow(r / ROWS, 1.9);
      for (let c = 0; c <= COLS; c++) points.push((c / COLS) * 2 - 1, depth);
    }
    const index: number[] = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = r * (COLS + 1) + c;
        index.push(i, i + 1, i + COLS + 1, i + 1, i + COLS + 2, i + COLS + 1);
      }
    }
    const landVao = gl.createVertexArray();
    gl.bindVertexArray(landVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(points), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
    const skyVao = gl.createVertexArray();

    const uniforms = (p: WebGLProgram) => ({
      size: gl.getUniformLocation(p, "uSize"),
      travel: gl.getUniformLocation(p, "uTravel"),
      dawn: gl.getUniformLocation(p, "uDawn"),
      time: gl.getUniformLocation(p, "uTime"),
    });
    const skyU = uniforms(sky);
    const landU = uniforms(land);

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = 0;
    let time = 0;
    let quietFor = 0;
    let start = 0;
    const goal = { travel: 0, dawn: 0 };
    const now = { travel: 0, dawn: 0 };

    const readScroll = () => {
      // On the home page the farmhouse comes first and covers this scene.
      start = Number(document.documentElement.dataset.fieldsFrom ?? 0);
      const room = Math.max(1, document.documentElement.scrollHeight - window.innerHeight - start);
      goal.travel = still ? 0 : Math.max(0, window.scrollY - start) * 0.022;
      goal.dawn = still ? 0.35 : Math.min(1, Math.max(0, window.scrollY - start) / room);
    };

    const draw = () => {
      gl.viewport(0, 0, el.width, el.height);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (const [program, u, vao] of [[sky, skyU, skyVao], [land, landU, landVao]] as const) {
        gl.useProgram(program);
        gl.bindVertexArray(vao);
        gl.uniform2f(u.size, el.width, el.height);
        gl.uniform1f(u.travel, now.travel);
        gl.uniform1f(u.dawn, now.dawn);
        gl.uniform1f(u.time, time);
        if (program === sky) {
          gl.disable(gl.DEPTH_TEST);
          gl.drawArrays(gl.TRIANGLES, 0, 3);
        } else {
          gl.enable(gl.DEPTH_TEST);
          gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
        }
      }
    };

    const tick = (t: number) => {
      const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016);
      last = t;
      const ease = 1 - Math.exp(-dt * 5);
      now.travel += (goal.travel - now.travel) * ease;
      now.dawn += (goal.dawn - now.dawn) * ease;
      quietFor += dt;
      // Keeps drifting gently for a few seconds after scrolling, then rests.
      time += dt * Math.max(0, 1 - Math.max(0, quietFor - 5) / 3);
      draw();
      frame = quietFor < 8 && !document.hidden ? requestAnimationFrame(tick) : 0;
      if (!frame) last = 0;
    };
    const wake = () => {
      readScroll();
      if (start && window.scrollY < start - window.innerHeight * 1.2) return;
      quietFor = 0;
      if (still) {
        Object.assign(now, goal);
        draw();
      } else if (!frame) frame = requestAnimationFrame(tick);
    };
    const resize = () => {
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.round(el.clientWidth * scale);
      const h = Math.round(el.clientHeight * scale);
      if (w !== el.width || h !== el.height) {
        el.width = w;
        el.height = h;
      }
      wake();
    };

    readScroll();
    Object.assign(now, goal);
    resize();
    el.dataset.ready = "true";
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", wake);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className={clsx(
        "pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh transition-opacity duration-700",
        "bg-[linear-gradient(to_bottom,#050506_35%,#3a0f0a_52%,#050506_60%)]",
        isHome ? "opacity-100" : "opacity-30"
      )}
    >
      <canvas ref={canvas} className="h-full w-full opacity-0 transition-opacity duration-1000 data-[ready=true]:opacity-100" />
    </div>
  );
}
