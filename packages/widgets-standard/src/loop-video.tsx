"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A silent film that repeats by itself, as a moving picture in a page. It can
 * always be stopped (WCAG 2.2.2), and does not start by itself for a visitor
 * who asked for less motion: they see the poster and a play button. Starting
 * is done here and not with the `autoplay` attribute, which knows no such wish.
 */
export function LoopVideo({ src, poster, label, play, pause }: { src: string; poster?: string; label: string; play: string; pause: string }) {
  const player = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  const start = () => {
    const el = player.current;
    if (!el) return;
    // React leaves `muted` out of the server's HTML; a browser only starts a muted film by itself.
    el.muted = true;
    void el.play().catch(() => {});
  };

  useEffect(() => {
    const less = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!less.matches) start();
    const onChange = () => less.matches && player.current?.pause();
    less.addEventListener("change", onChange);
    return () => less.removeEventListener("change", onChange);
  }, [src]);

  return (
    <div className="relative">
      <video
        ref={player}
        src={src}
        poster={poster}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="aspect-video w-full rounded-lg border border-line bg-black"
      />
      <button
        type="button"
        onClick={() => (playing ? player.current?.pause() : start())}
        aria-label={playing ? pause : play}
        title={playing ? pause : play}
        className="absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full border border-line bg-background/80 text-foreground hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden>
          <path d={playing ? "M3 2h4v12H3zM9 2h4v12H9z" : "M4 2l10 6-10 6z"} />
        </svg>
      </button>
    </div>
  );
}
