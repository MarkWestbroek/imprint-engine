"use client";

import { useRef, useState } from "react";

export type SwitchableVideo = {
  label: string;
  url: string;
  poster?: string;
  caption?: string;
};

/**
 * One player, several versions of the same film (e.g. two soundtracks).
 * Switching keeps the position and whether it was playing, so a visitor
 * can compare the versions at the same moment.
 */
export function VideoSwitcher({ videos, label }: { videos: SwitchableVideo[]; label: string }) {
  const [selected, setSelected] = useState(0);
  const player = useRef<HTMLVideoElement>(null);
  const resume = useRef<{ time: number; playing: boolean } | null>(null);
  const video = videos[selected];
  if (!video) return null;

  function choose(index: number) {
    if (index === selected) return;
    const el = player.current;
    resume.current = el ? { time: el.currentTime, playing: !el.paused && !el.ended } : null;
    setSelected(index);
  }

  function onLoadedMetadata() {
    const el = player.current;
    const r = resume.current;
    resume.current = null;
    if (!el || !r) return;
    if (r.time > 0) el.currentTime = Math.min(r.time, el.duration || r.time);
    if (r.playing) void el.play().catch(() => {});
  }

  return (
    <figure>
      <div
        className="mb-3 inline-flex flex-wrap gap-1 rounded-lg border border-line bg-background/60 p-1"
        role="group"
        aria-label={label}
      >
        {videos.map((item, index) => (
          <button
            key={`${item.label}-${item.url}`}
            type="button"
            aria-pressed={index === selected}
            onClick={() => choose(index)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              index === selected
                ? "bg-accent text-background"
                : "text-muted hover:bg-surface hover:text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <video
        ref={player}
        key={video.url}
        src={video.url}
        poster={video.poster}
        controls
        playsInline
        preload="metadata"
        onLoadedMetadata={onLoadedMetadata}
        className="aspect-video w-full rounded-lg border border-line bg-black"
      />
      {video.caption && (
        <figcaption className="mt-2 text-sm text-muted">{video.caption}</figcaption>
      )}
    </figure>
  );
}
