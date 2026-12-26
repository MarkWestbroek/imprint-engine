"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { clock, W, X0, X1 } from "./score-geometry";

/**
 * The moving part of the score widget: one player (a film or a recording) and
 * the server-drawn score that follows it. With a film the score has three
 * places: below it, small in a corner, or over the whole picture; or it is
 * off, and the film stands alone.
 */
export type ScorePlace = "below" | "corner" | "over" | "none";
export type ScorePlayerLabels = {
  place: string;
  below: string;
  corner: string;
  over: string;
  none: string;
  play: string;
  pause: string;
  fullscreen: string;
  leaveFullscreen: string;
  dragHint: string;
};

type Corner = { right: boolean; bottom: boolean };

const noSubscribe = () => () => {};
const canFullscreen = () => document.fullscreenEnabled === true;

export function ScorePlayer({
  kind,
  src,
  poster,
  duration,
  strip,
  full,
  place: startPlace = "below",
  labels,
}: {
  kind: "video" | "audio";
  src: string;
  poster?: string;
  /** Length of the score, in seconds. */
  duration: number;
  /** The score as a low strip: below the player, and in the corner. */
  strip: ReactNode;
  /** The score with high rows, for over the film. */
  full?: ReactNode;
  place?: ScorePlace;
  labels: ScorePlayerLabels;
}) {
  const root = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLVideoElement & HTMLAudioElement>(null);
  const mini = useRef<HTMLDivElement>(null);
  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const sliding = useRef(false);
  const lastScroll = useRef<number | null>(null);
  const [place, setPlace] = useState<ScorePlace>(kind === "video" ? startPlace : "below");
  const [back, setBack] = useState<ScorePlace>(startPlace === "over" ? "below" : startPlace);
  const [corner, setCorner] = useState<Corner>({ right: true, bottom: true });
  const [playing, setPlaying] = useState(false);
  const [isFull, setIsFull] = useState(false);
  const fullscreenOffered = useSyncExternalStore(noSubscribe, canFullscreen, () => false);

  /** Put the line (and the slider's value) where the player is. */
  const draw = useCallback(() => {
    const el = media.current;
    const box = root.current;
    if (!el || !box) return;
    const t = Math.min(el.currentTime, duration);
    const x = X0 + ((X1 - X0) * t) / duration;
    box.querySelector("[data-score-cursor]")?.setAttribute("transform", `translate(${x.toFixed(2)} 0)`);
    const bar = box.querySelector("[data-score-bar]");
    bar?.setAttribute("aria-valuenow", String(Math.round(t)));
    bar?.setAttribute("aria-valuetext", clock(t));
    // On a narrow screen the strip scrolls: turn the page when the line leaves it, not when the reader scrolled away.
    const scroller = box.querySelector<HTMLElement>("[data-score-scroll]");
    if (scroller && scroller.scrollWidth > scroller.clientWidth) {
      const at = (x / W) * scroller.scrollWidth - scroller.scrollLeft;
      const untouched = lastScroll.current === scroller.scrollLeft;
      if (at >= 0 && at <= scroller.clientWidth) lastScroll.current = scroller.scrollLeft;
      else if (untouched && !el.paused) {
        scroller.scrollLeft += at - 24;
        lastScroll.current = scroller.scrollLeft;
      }
    }
  }, [duration]);

  // Every frame while playing; the media events cover the rest.
  useEffect(() => {
    if (!playing) return;
    let frame = requestAnimationFrame(function step() {
      draw();
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing, draw]);

  // The score is drawn anew in another place: line first where the film is.
  useEffect(draw, [draw, place]);

  const enterFullscreen = (el: HTMLElement | null) => void el?.requestFullscreen().catch(() => {});
  const show = (next: ScorePlace) => {
    if (next === "over" && place !== "over") setBack(place);
    setPlace(next);
    // Already full screen with the score: go on with the film alone.
    if (next === "none" && isFull) enterFullscreen(media.current);
  };

  useEffect(() => {
    if (place !== "over") return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement) setPlace(back);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [place, back]);

  useEffect(() => {
    const onChange = () => setIsFull(document.fullscreenElement !== null && document.fullscreenElement === root.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const play = () => void media.current?.play().catch(() => {});
  const toggle = () => (media.current?.paused ? play() : media.current?.pause());
  const seek = (t: number) => {
    const el = media.current;
    if (!el) return;
    const end = Math.min(duration, Number.isFinite(el.duration) ? el.duration : duration);
    el.currentTime = Math.max(0, Math.min(end - 0.05, t));
    draw();
  };

  // ---- the time bar ----
  const barOf = (target: EventTarget) => (target as Element).closest("[data-score-bar]");
  const seekTo = (bar: Element, clientX: number) => {
    const r = bar.getBoundingClientRect();
    seek(((clientX - r.left) / r.width) * duration);
  };
  const barProps = {
    onPointerDown: (e: PointerEvent) => {
      const bar = barOf(e.target);
      if (!bar || e.button !== 0) return;
      sliding.current = true;
      bar.setPointerCapture(e.pointerId);
      seekTo(bar, e.clientX);
      play();
    },
    onPointerMove: (e: PointerEvent) => {
      const bar = sliding.current && barOf(e.target);
      if (bar) seekTo(bar, e.clientX);
    },
    onPointerUp: () => void (sliding.current = false),
    onPointerCancel: () => void (sliding.current = false),
    onKeyDown: (e: KeyboardEvent) => {
      const el = media.current;
      if (!el || !barOf(e.target)) return;
      const moves: Record<string, number> = {
        ArrowLeft: el.currentTime - 2, ArrowDown: el.currentTime - 2, ArrowRight: el.currentTime + 2, ArrowUp: el.currentTime + 2,
        PageDown: el.currentTime - 10, PageUp: el.currentTime + 10, Home: 0, End: duration,
      };
      if (e.key === " " || e.key === "Enter") toggle();
      else if (e.key in moves) seek(moves[e.key]!);
      else return;
      e.preventDefault();
    },
  };

  // ---- the small score: drag it, and it settles in the nearest corner ----
  const drop = (e: PointerEvent) => {
    const box = mini.current;
    const stage = box?.parentElement;
    if (!box || !stage || !dragStart.current) return;
    dragStart.current = null;
    const b = box.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    box.style.transform = "";
    if (e.type === "pointercancel") return;
    setCorner({ right: b.left + b.width / 2 > s.left + s.width / 2, bottom: b.top + b.height / 2 > s.top + s.height / 2 });
  };

  const mediaProps = {
    ref: media,
    src,
    controls: true,
    preload: "metadata" as const,
    onPlay: () => setPlaying(true),
    onPause: () => setPlaying(false),
    onEnded: () => setPlaying(false),
    onSeeked: draw,
    onTimeUpdate: draw,
  };

  const below = (
    <div data-score-scroll="" className={`overflow-x-auto rounded-lg border border-line bg-surface ${isFull ? "max-h-[42vh] shrink-0 overflow-y-auto" : ""}`} {...barProps}>
      <div className="min-w-[940px]">{strip}</div>
    </div>
  );

  if (kind === "audio") {
    return (
      <div ref={root} className="space-y-3">
        <audio {...mediaProps} className="w-full" />
        {below}
      </div>
    );
  }

  const button = "rounded-md px-3 py-1.5 text-sm font-medium transition";
  const plain = `${button} text-muted hover:bg-surface hover:text-foreground`;
  return (
    <div ref={root} className={isFull ? "flex h-full flex-col gap-2 bg-background p-2 text-foreground" : "space-y-3"}>
      <div className={`relative overflow-hidden rounded-lg bg-black ${isFull ? "min-h-0 flex-1" : "aspect-video border border-line"}`}>
        {/* The browser's own full screen shows the film without the score: right for the film alone, not beside a score. */}
        <video {...mediaProps} poster={poster} playsInline controlsList={fullscreenOffered && place !== "none" ? "nofullscreen" : undefined} className="h-full w-full object-contain" />
        {place === "corner" && (
          <div
            ref={mini}
            data-score-mini=""
            title={labels.dragHint}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              dragStart.current = { x: e.clientX, y: e.clientY };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              const from = dragStart.current;
              if (from) e.currentTarget.style.transform = `translate(${e.clientX - from.x}px, ${e.clientY - from.y}px)`;
            }}
            onPointerUp={drop}
            onPointerCancel={drop}
            onDoubleClick={() => show("over")}
            className={`absolute w-[42%] cursor-grab touch-none overflow-hidden rounded-md border border-line bg-background/75 shadow-lg active:cursor-grabbing [&_[data-score-notes]]:[stroke-width:6] ${
              corner.right ? "right-3" : "left-3"
            } ${corner.bottom ? "bottom-20" : "top-3"}`}
          >
            {/* Without the names: the drawing is wider than its frame and starts at the first second. */}
            <div inert style={{ width: `${(W / (W - X0)) * 100}%`, marginLeft: `${(-X0 / (W - X0)) * 100}%` }}>
              {strip}
            </div>
          </div>
        )}
        {place === "over" && (
          <div
            data-score-over=""
            // The film's own controls stay free below it.
            className="absolute inset-x-0 bottom-16 top-0 bg-background/75"
            {...barProps}
            onDoubleClick={(e) => {
              if (!barOf(e.target) && !(e.target as Element).closest("a")) setPlace(back);
            }}
          >
            {full}
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={toggle} className={`${plain} border border-line`}>
          {playing ? labels.pause : labels.play}
        </button>
        <div role="group" aria-label={labels.place} className="inline-flex flex-wrap gap-1 rounded-lg border border-line bg-background/60 p-1">
          {(["below", "corner", "over", "none"] as const).map((p) => (
            <button key={p} type="button" aria-pressed={place === p} onClick={() => show(p)} className={place === p ? `${button} bg-accent text-background` : plain}>
              {labels[p]}
            </button>
          ))}
        </div>
        {fullscreenOffered && (
          <button type="button" onClick={() => (isFull ? void document.exitFullscreen().catch(() => {}) : enterFullscreen(place === "none" ? media.current : root.current))} className={`${plain} ml-auto border border-line`}>
            {isFull ? labels.leaveFullscreen : labels.fullscreen}
          </button>
        )}
      </div>
      {place === "below" && below}
    </div>
  );
}
