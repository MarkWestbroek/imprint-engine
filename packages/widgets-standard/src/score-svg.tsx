import { scoreName, type Score } from "./score";
import { BAR, clock, LEVELS, notePaths, ROW, TOP, tickStep, timeX, W, X0, X1 } from "./score-geometry";

/**
 * A score as one SVG, drawn on the server (widget `score`). In the site's
 * colours: only token classes. `./score-island.tsx` finds the time bar and the
 * play line by their data attributes and moves them; everything else is still.
 *
 * `fill` draws it for on top of a film: rows as high as a 2:1 picture allows
 * and larger names. There a double click closes the score, so only the name of
 * a section is a link; elsewhere its whole area is.
 */
export type ScoreTexts = { score: string; timeBar: string; playSound: string; openSection: string };

export function ScoreSvg({
  score,
  locale,
  sounds,
  songs,
  texts,
  playable,
  fill = false,
}: {
  score: Score;
  locale?: string;
  /** Per voice: where its name leads. */
  sounds: (string | undefined)[];
  /** Per section: where its area leads. */
  songs: (string | undefined)[];
  texts: ScoreTexts;
  /** There is a player: draw the time bar as a slider, and the play line. */
  playable: boolean;
  fill?: boolean;
}) {
  const { duration, voices, sections, accent } = score;
  const row = fill ? Math.max(ROW, Math.floor((W / 2 - TOP - 10) / voices.length)) : ROW;
  const bottom = TOP + voices.length * row;
  const height = bottom + 10;
  const x = (t: number) => timeX(t, duration);
  const step = tickStep(duration);
  const ticks = Array.from({ length: Math.floor(duration / step) + 1 }, (_, i) => i * step);
  const nameSize = fill ? 19 : 13.5;
  const link = { target: "_blank", rel: "noopener" };

  return (
    <svg viewBox={`0 0 ${W} ${height}`} role="group" aria-label={texts.score} className="block h-full w-full select-none">
      {sections.map((s, i) => {
        const from = x(s.t);
        const width = Math.max(0, x(sections[i + 1]?.t ?? duration) - from);
        const name = scoreName(s.name, locale);
        // A nested svg cuts off a name that is longer than its section.
        const label = (
          <svg x={from} y={4} width={width} height={BAR - 4}>
            <text x={7} y={19} fontSize={fill ? 17 : 14} fontWeight={600} className={`fill-accent ${songs[i] ? "group-hover:underline" : ""}`}>
              {name}
            </text>
          </svg>
        );
        return (
          <g key={i}>
            <rect x={from} y={4} width={width} height={height - 8} className={i % 2 ? "fill-foreground/5" : "fill-accent/10"} />
            {songs[i] ? (
              <a href={songs[i]} {...link} className="group" aria-label={`${name}: ${texts.openSection}`}>
                <title>{texts.openSection}</title>
                {label}
                <rect x={from} y={4} width={width} height={BAR - 4} fillOpacity={0} />
              </a>
            ) : (
              label
            )}
          </g>
        );
      })}
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={TOP - 10} y2={TOP - 2} className="stroke-foreground/50" />
          <text x={x(t)} y={TOP - 14} textAnchor="middle" fontSize={fill ? 15 : 12} className="fill-muted">
            {clock(t)}
          </text>
        </g>
      ))}
      {voices.map((voice, i) => {
        const y = TOP + i * row;
        const name = scoreName(voice.name, locale);
        const text = (
          <text x={X0 - 12} y={y + row / 2 + nameSize / 3} textAnchor="end" fontSize={nameSize} className={sounds[i] ? "fill-accent group-hover:underline" : "fill-foreground"}>
            {name}
          </text>
        );
        return (
          <g key={i}>
            <line x1={0} x2={W} y1={y} y2={y} className="stroke-foreground/10" />
            {sounds[i] ? (
              <a href={sounds[i]} {...link} className="group" aria-label={`${name}: ${texts.playSound}`}>
                <title>{texts.playSound}</title>
                <rect x={0} y={y} width={X0 - 4} height={row} fillOpacity={0} />
                {text}
              </a>
            ) : (
              text
            )}
            <g transform={`translate(0 ${y})`} data-score-notes="" className="fill-none stroke-accent" strokeWidth={fill ? 5 : 3} aria-hidden>
              {notePaths(voice.notes, duration, row).map((d, level) => d && <path key={level} d={d} strokeOpacity={LEVELS[level]} />)}
            </g>
          </g>
        );
      })}
      {/* The area of a section for the mouse; its name above is the same link for the keyboard. */}
      {!fill &&
        sections.map((s, i) => {
          const href = songs[i];
          if (!href) return null;
          return (
            <a key={i} href={href} {...link} tabIndex={-1} aria-hidden>
              <title>{texts.openSection}</title>
              <rect x={x(s.t)} y={TOP} width={Math.max(0, x(sections[i + 1]?.t ?? duration) - x(s.t))} height={bottom - TOP} className="fill-foreground/0 hover:fill-foreground/5" />
            </a>
          );
        })}
      {accent && (
        <g className="pointer-events-none">
          <line x1={x(accent.t)} x2={x(accent.t)} y1={BAR} y2={bottom} strokeDasharray="3 4" className="stroke-accent/60" />
          <text x={x(accent.t) + 6} y={bottom - 5} fontSize={fill ? 15 : 12} strokeWidth={4} paintOrder="stroke" className="fill-accent stroke-background">
            {scoreName(accent.name, locale)}
          </text>
        </g>
      )}
      {playable && (
        <>
          <g data-score-cursor="" transform={`translate(${X0} 0)`} className="pointer-events-none">
            <line y1={BAR + 2} y2={bottom} strokeWidth={2} className="stroke-foreground" />
            <path d={`M-7 ${BAR}h14l-7 11z`} className="fill-foreground" />
          </g>
          <rect
            data-score-bar=""
            x={X0}
            y={BAR}
            width={X1 - X0}
            height={TOP - BAR}
            tabIndex={0}
            role="slider"
            aria-label={texts.timeBar}
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={0}
            aria-valuetext={clock(0)}
            className="cursor-pointer touch-none fill-foreground/5 hover:fill-foreground/10"
          />
        </>
      )}
    </svg>
  );
}
