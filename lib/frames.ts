// Plays a clip by scroll position.
//
// Normally the clip arrives as one streamed file of H.264 pictures (`pack`) and
// the browser's own video decoder unpacks the few around the current one. That
// is sharp, light and quick. Browsers without that decoder get the same clip as
// numbered WebP pictures instead (`url`).

export interface FrameOptions {
  /** Path without extension: reads `${pack}.json` and `${pack}.bin`. */
  pack: string;
  url: (i: number) => string;
  last: number;
  /** The WebP version may only have every nth picture. */
  step?: number;
  /** How many pictures to keep unpacked either side of the current one. */
  keep: number;
  /** Mix neighbouring pictures, for clips that move very slowly. */
  blend?: boolean;
}

interface Pack {
  codec: string;
  description: string;
  /** Every nth picture can be unpacked without the ones before it. */
  group: number;
  sizes: number[];
}

export type Frames = ReturnType<typeof createFrames>;

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

export function createFrames({ pack, url, last, step = 1, keep, blend = false }: FrameOptions) {
  const stop = new AbortController();
  const ready = new Map<number, ImageBitmap>();
  let every = step;
  let wanted = 0;
  let onChange = () => {};
  /** Unpacks pictures near the wanted one; set by whichever version is in use. */
  let pump = () => {};
  let closeDecoder = () => {};

  const snap = (f: number) => Math.min(last, Math.round(f / every) * every);
  const add = (i: number, bmp: ImageBitmap) => {
    if (stop.signal.aborted || ready.has(i)) return bmp.close();
    ready.set(i, bmp);
    for (const [k, old] of ready)
      if (Math.abs(k - wanted) > keep * every * 1.5 && Math.abs(k - wanted) > Math.abs(i - wanted)) {
        old.close();
        ready.delete(k);
      }
    onChange();
  };
  // A dropped connection shouldn't cost the visitor the whole scene.
  const get = async (path: string) => {
    for (let tries = 1; ; tries++) {
      try {
        const res = await fetch(path, { signal: stop.signal });
        if (!res.ok) throw new Error(`${path}: ${res.status}`);
        return res;
      } catch (err) {
        if (stop.signal.aborted || tries === 4) throw err;
        await pause(400 * tries);
      }
    }
  };

  async function startPack(firstOnly: boolean) {
    if (typeof VideoDecoder === "undefined") throw new Error("No video decoder");
    const info: Pack = await (await get(`${pack}.json`)).json();
    const config: VideoDecoderConfig = {
      codec: info.codec,
      description: Uint8Array.from(atob(info.description), (c) => c.charCodeAt(0)),
      optimizeForLatency: true,
    };
    if (!(await VideoDecoder.isConfigSupported(config)).supported) throw new Error("Clip format not supported");

    const starts = [0];
    for (const size of info.sizes) starts.push(starts[starts.length - 1] + size);
    const bytes = new Uint8Array(starts[starts.length - 1]);
    let loaded = 0;
    let busy = false;
    let broken: unknown;
    let copies: Promise<void>[] = [];

    const decoder = new VideoDecoder({
      output: (picture) => {
        const i = picture.timestamp;
        copies.push(
          createImageBitmap(picture)
            .then((bmp) => add(i, bmp))
            .catch(() => {})
            .finally(() => picture.close())
        );
      },
      error: (err) => (broken = err),
    });
    closeDecoder = () => decoder.state !== "closed" && decoder.close();
    decoder.configure(config);

    // The nearest group of pictures that is needed, downloaded and not yet unpacked.
    const next = () => {
      const { group } = info;
      const here = Math.floor(Math.min(last, Math.round(wanted)) / group);
      const reach = Math.ceil(keep / group);
      for (let d = 0; d <= reach; d++)
        for (const g of d ? [here + d, here - d] : [here]) {
          const from = g * group;
          const to = Math.min(last, from + group - 1);
          if (from < 0 || from > last || starts[to + 1] > loaded) continue;
          for (let i = from; i <= to; i++) if (!ready.has(i)) return [from, to];
        }
    };
    const run = async () => {
      if (busy) return;
      busy = true;
      try {
        for (let job = next(); job && !stop.signal.aborted; job = next()) {
          const [from, to] = job;
          copies = [];
          for (let i = from; i <= to; i++)
            decoder.decode(
              new EncodedVideoChunk({
                type: i === from ? "key" : "delta",
                timestamp: i,
                data: bytes.subarray(starts[i], starts[i + 1]),
              })
            );
          await decoder.flush();
          await Promise.all(copies);
          if (broken) throw broken;
          // Pictures that arrived after the visitor scrolled away are let go again.
          if (!ready.has(from) && Math.abs(from - wanted) <= keep) break;
        }
      } catch (err) {
        broken ??= err;
      }
      busy = false;
    };

    const res = await get(`${pack}.bin`);
    const reader = res.body!.getReader();
    const firstGroup = starts[Math.min(info.sizes.length, info.group)];
    const read = async (until: number) => {
      while (loaded < until) {
        const { done, value } = await reader.read();
        if (done) throw new Error("Clip ended early");
        bytes.set(value, loaded);
        loaded += value.length;
        if (!busy) void run();
      }
    };
    await read(firstGroup);
    for (let waited = 0; !ready.size && !broken && waited < 4000; waited += 20) {
      void run();
      await pause(20);
    }
    if (broken || !ready.size) throw broken ?? new Error("Clip could not be unpacked");
    every = 1;
    pump = () => void run();
    onChange();
    if (firstOnly) return void reader.cancel().catch(() => {});
    void read(bytes.length)
      .then(() => void run())
      .catch(() => {
        // Connection lost part way: carry on with the picture version.
        if (!stop.signal.aborted) void startPictures(false).catch(() => {});
      });
  }

  async function startPictures(firstOnly: boolean) {
    const files = new Map<number, Blob>();
    const opening = new Set<number>();
    every = step;
    const load = async (i: number) => {
      if (!files.has(i)) files.set(i, await (await get(url(i))).blob());
    };
    const open = (i: number) => {
      const file = files.get(i);
      if (!file || ready.has(i) || opening.has(i)) return;
      opening.add(i);
      createImageBitmap(file)
        .then((bmp) => add(i, bmp))
        .catch(() => files.delete(i))
        .finally(() => opening.delete(i));
    };
    await load(0);
    add(0, await createImageBitmap(files.get(0)!));
    pump = () => {
      for (let d = 0; d <= keep / 2; d++) {
        open(snap(wanted + d * step));
        open(Math.max(0, snap(wanted - d * step)));
      }
      const near = nearest(files.keys());
      if (near !== undefined) open(near);
    };
    if (firstOnly) return;
    const order = [last];
    for (const gap of [24, 8, 4, 2, 1]) for (let i = 0; i <= last; i += gap * step) order.push(snap(i));
    const queue = [...new Set(order)];
    const worker = async () => {
      for (let i = queue.shift(); i !== undefined; i = queue.shift()) {
        await load(i).catch(() => {});
        if (stop.signal.aborted) return;
        if (Math.abs(i - wanted) <= keep * step) onChange();
      }
    };
    void Promise.all(Array.from({ length: 8 }, worker));
  }

  const nearest = (from: Iterable<number>) => {
    let best: number | undefined;
    for (const i of from) if (best === undefined || Math.abs(i - wanted) < Math.abs(best - wanted)) best = i;
    return best;
  };

  return {
    snap,
    /** Resolves once the first picture is ready; the rest loads quietly behind it. */
    async start(changed: () => void, firstOnly = false) {
      onChange = changed;
      try {
        await startPack(firstOnly);
      } catch (err) {
        if (stop.signal.aborted) return;
        console.info("Using the picture version of", pack, err);
        closeDecoder();
        await startPictures(firstOnly);
      }
    },
    /** Draws picture f, or the closest one that is ready. */
    draw(f: number, paint: (img: ImageBitmap, alpha: number) => void) {
      wanted = f;
      pump();
      const low = Math.floor(f / every) * every;
      const high = Math.min(last, low + every);
      const a = ready.get(low);
      const b = ready.get(high);
      if (blend && a && b && f > low && high > low) {
        paint(a, 1);
        return paint(b, (f - low) / (high - low));
      }
      const i = ready.has(snap(f)) ? snap(f) : nearest(ready.keys());
      if (i !== undefined) paint(ready.get(i)!, 1);
    },
    dispose() {
      stop.abort();
      closeDecoder();
      ready.forEach((bmp) => bmp.close());
      ready.clear();
    },
  };
}
