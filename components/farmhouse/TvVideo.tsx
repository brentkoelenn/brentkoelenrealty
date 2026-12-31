"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";

// The YouTube player that sits exactly over the TV. It starts when the camera
// arrives, pauses when you walk away, and reports when it finishes.
// Browsers only allow sound after a click or tap, so when there hasn't been one
// the video starts muted with a clear button to turn the sound on.

type Player = {
  playVideo(): void; pauseVideo(): void; mute(): void; unMute(): void; isMuted(): boolean;
  seekTo(s: number, ahead: boolean): void; destroy(): void;
};
type YouTube = { Player: new (el: HTMLElement, options: object) => Player };
declare global {
  interface Window {
    YT?: YouTube;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let api: Promise<YouTube> | undefined;
function loadYouTube() {
  api ??= new Promise((resolve, reject) => {
    if (window.YT?.Player) return resolve(window.YT);
    window.onYouTubeIframeAPIReady = () => resolve(window.YT!);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      api = undefined;
      reject(new Error("YouTube did not load"));
    };
    document.head.append(script);
  });
  return api;
}

const ENDED = 0;
const PLAYING = 1;

export default function TvVideo({
  id, load, active, onPlaying, onEnded,
}: {
  id: string;
  load: boolean;
  active: boolean;
  onPlaying: (playing: boolean) => void;
  onEnded: () => void;
}) {
  const mount = useRef<HTMLDivElement>(null);
  const player = useRef<Player | null>(null);
  const callbacks = useRef({ onPlaying, onEnded, active });
  const finished = useRef(false);
  const isPlaying = useRef(false);
  const [ready, setReady] = useState(false);
  const [showing, setShowing] = useState(false);
  const [muted, setMuted] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    callbacks.current = { onPlaying, onEnded, active };
  });

  useEffect(() => {
    if (!load || !id) return;
    let gone = false;
    loadYouTube()
      .then((YT) => {
        if (gone || !mount.current || player.current) return;
        const el = document.createElement("div");
        mount.current.append(el);
        player.current = new YT.Player(el, {
          host: "https://www.youtube-nocookie.com",
          videoId: id,
          width: "100%",
          height: "100%",
          playerVars: { rel: 0, playsinline: 1, modestbranding: 1 },
          events: {
            onReady: () => !gone && setReady(true),
            onError: () => !gone && setFailed(true),
            onStateChange: ({ data }: { data: number }) => {
              if (gone) return;
              if (data === PLAYING) {
                finished.current = false;
                setShowing(true);
              }
              isPlaying.current = data === PLAYING;
              callbacks.current.onPlaying(data === PLAYING);
              if (data === ENDED && !finished.current) {
                finished.current = true;
                setShowing(false);
                if (callbacks.current.active) callbacks.current.onEnded();
              }
            },
          },
        });
      })
      .catch(() => !gone && setFailed(true));
    return () => {
      gone = true;
      player.current?.destroy();
      player.current = null;
    };
  }, [load, id]);

  useEffect(() => {
    const p = player.current;
    if (!ready || !p) return;
    if (!active) {
      p.pauseVideo();
      return;
    }
    if (finished.current) return;
    if (navigator.userActivation?.hasBeenActive) p.unMute();
    else p.mute();
    p.playVideo();
    const check = setTimeout(() => {
      // Some browsers still refuse sound here; start silently instead.
      if (!isPlaying.current) {
        p.mute();
        p.playVideo();
      }
      setMuted(p.isMuted());
    }, 1500);
    return () => clearTimeout(check);
  }, [active, ready]);

  const turnOnSound = () => {
    const p = player.current;
    if (!p) return;
    p.unMute();
    p.seekTo(0, true);
    p.playVideo();
    setMuted(false);
  };

  if (!id)
    return (
      <p className="absolute left-[6%] top-1/2 max-w-[42%] -translate-y-1/2 font-display text-[clamp(1rem,3.4vw,3.2rem)] font-semibold leading-none text-snow">
        Video coming soon
      </p>
    );
  if (failed)
    return (
      <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer" className="absolute bottom-[8%] left-[6%] rounded-sm bg-snow px-5 py-3 font-semibold text-void">
        Watch my video on YouTube
      </a>
    );
  return (
    <>
      <div ref={mount} className={`tv-player absolute inset-0 transition-opacity duration-700 ${showing ? "opacity-100" : "opacity-0"}`} />
      {active && showing && muted && (
        <button
          type="button"
          onClick={turnOnSound}
          className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-3 whitespace-nowrap rounded-sm bg-brand-red px-6 py-4 text-lg font-semibold text-white shadow-2xl transition-brand hover:bg-brand-red-dark"
        >
          <Volume2 size={24} /> Turn on sound
        </button>
      )}
    </>
  );
}
