// Plays a clip by scroll position: the clip is saved as numbered pictures, and
// this loads them in the background and keeps only the nearby ones unpacked.

export interface FrameOptions {
  url: (i: number) => string;
  last: number;
  /** Use every nth picture. */
  step?: number;
  /** How many pictures to keep unpacked around the current one. */
  keep: number;
  /** Load a few pictures from the whole clip first, then fill the gaps. */
  gaps: number[];
}

export type Frames = ReturnType<typeof createFrames>;

export function createFrames({ url, last, step = 1, keep, gaps }: FrameOptions) {
  const stop = new AbortController();
  const files = new Map<number, Blob>();
  const ready = new Map<number, ImageBitmap>();
  const opening = new Set<number>();
  const snap = (f: number) => Math.min(last, Math.round(f / step) * step);
  let wanted = 0;
  let onChange = () => {};

  const load = async (i: number) => {
    if (files.has(i)) return;
    // A dropped connection shouldn't cost the visitor the whole scene.
    for (let tries = 1; ; tries++) {
      try {
        const res = await fetch(url(i), { signal: stop.signal });
        if (!res.ok) throw new Error(`${url(i)}: ${res.status}`);
        files.set(i, await res.blob());
        return;
      } catch (err) {
        if (stop.signal.aborted || tries === 4) throw err;
        await new Promise((done) => setTimeout(done, 400 * tries));
      }
    }
  };
  const open = (i: number) => {
    const file = files.get(i);
    if (!file || ready.has(i) || opening.has(i)) return;
    opening.add(i);
    createImageBitmap(file)
      .then((bmp) => {
        if (stop.signal.aborted || Math.abs(i - wanted) > keep * step * 2) return bmp.close();
        ready.set(i, bmp);
        onChange();
      })
      .catch(() => files.delete(i))
      .finally(() => opening.delete(i));
  };
  const nearest = (f: number, from: Iterable<number>) => {
    let best: number | undefined;
    for (const i of from) if (best === undefined || Math.abs(i - f) < Math.abs(best - f)) best = i;
    return best;
  };

  return {
    snap,
    /** Loads the first picture, then the rest quietly behind it. */
    async start(changed: () => void, firstOnly = false) {
      onChange = changed;
      await load(0);
      const first = await createImageBitmap(files.get(0)!);
      if (stop.signal.aborted) return first.close();
      ready.set(0, first);
      onChange();
      if (firstOnly) return;
      const order = [last];
      for (const gap of gaps) for (let i = 0; i <= last; i += gap) order.push(snap(i));
      const queue = [...new Set(order)];
      const worker = async () => {
        for (let i = queue.shift(); i !== undefined; i = queue.shift()) {
          await load(i).catch(() => {});
          if (stop.signal.aborted) return;
          if (Math.abs(i - wanted) <= keep * step) onChange();
        }
      };
      void Promise.all(Array.from({ length: 8 }, worker));
    },
    /** Draws picture f, blending neighbours so slow scrolling stays smooth. */
    draw(f: number, paint: (img: ImageBitmap, alpha: number) => void) {
      wanted = f;
      for (let d = 0; d <= keep / 2; d++) {
        open(snap(f + d * step));
        open(Math.max(0, snap(f - d * step)));
      }
      if (ready.size > keep * 1.6)
        for (const [i, bmp] of ready)
          if (Math.abs(i - f) > keep * step) {
            bmp.close();
            ready.delete(i);
          }
      if (!ready.has(snap(f))) {
        const i = nearest(f, files.keys());
        if (i !== undefined) open(i);
      }
      const low = Math.floor(f / step) * step;
      const high = Math.min(last, low + step);
      const a = ready.get(low);
      const b = ready.get(high);
      if (a && b) {
        paint(a, 1);
        if (f > low && high > low) paint(b, (f - low) / (high - low));
      } else {
        const i = nearest(f, ready.keys());
        if (i !== undefined) paint(ready.get(i)!, 1);
      }
    },
    dispose() {
      stop.abort();
      ready.forEach((bmp) => bmp.close());
      ready.clear();
      files.clear();
    },
  };
}
