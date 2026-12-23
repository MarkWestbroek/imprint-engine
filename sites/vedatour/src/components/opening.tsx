import Link from "next/link";

export type OpeningProps = { eyebrow?: string; heading: string; text?: string; buttonLabel?: string; buttonUrl?: string; imageAlt?: string };
/** The portrait as the viewer resolved it from the library: `src`, `srcSet`, `sizes`, sizes. */
type Portrait = React.ImgHTMLAttributes<HTMLImageElement> | null;

const RAYS = Array.from({ length: 19 }, (_, i) => (Math.PI * i) / 18);
const at = (r: number, a: number) => `${(400 - r * Math.cos(a)).toFixed(1)} ${(400 - r * Math.sin(a)).toFixed(1)}`;

/** The opening of the home page (widget `opening`): the page's heading on a dark band, with a rising sun drawn behind it and, when given, a portrait beside the text. */
export function Opening({ eyebrow, heading, text, buttonLabel, buttonUrl, imageAlt, portrait = null }: OpeningProps & { portrait?: Portrait }) {
  return (
    <section className="vt-opening">
      <svg viewBox="0 0 800 400" aria-hidden="true" className="vt-opening-sun">
        <g fill="none" stroke="currentColor" strokeWidth="1.5">
          {[120, 190, 270, 360].map((r) => (
            <path key={r} d={`M ${at(r, 0)} A ${r} ${r} 0 0 1 ${at(r, Math.PI)}`} />
          ))}
          {RAYS.map((a) => (
            <path key={a} d={`M ${at(120, a)} L ${at(360, a)}`} />
          ))}
        </g>
      </svg>
      <div className={`vt-container vt-opening-text${portrait ? " vt-opening-with-image" : ""}`}>
        {/* A plain img: a library asset or any URL an editor fills in. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {portrait ? <img {...portrait} className="vt-opening-image" alt={imageAlt ?? portrait.alt ?? ""} /> : null}
        <div>
          {eyebrow ? <p className="vt-eyebrow">{eyebrow}</p> : null}
          <h1>{heading}</h1>
          {text ? <p className="vt-lead">{text}</p> : null}
          {buttonLabel && buttonUrl ? (
            <Link className="vt-button" href={buttonUrl}>
              {buttonLabel}
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
