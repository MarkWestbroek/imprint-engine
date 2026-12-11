import Link from "next/link";

export type OpeningProps = {
  kop: string;
  tekst?: string;
  knopLabel?: string;
  knopUrl?: string;
  /** A path under public/ or a URL. */
  beeld?: string;
  beeldAlt?: string;
};

/**
 * The opening of the home page (widget `opening`): a wide photo across the
 * screen, and below it on a sand band the heading (the page title, h1), one
 * line and one button. The photo stays a photo, without text over it, so it
 * keeps its warmth and the heading stays readable at every width.
 */
export function Opening({ kop, tekst, knopLabel, knopUrl, beeld, beeldAlt = "" }: OpeningProps) {
  return (
    <section className="op">
      {beeld ? (
        // A plain img: the photo is a static file in public/, already sized for the web.
        // eslint-disable-next-line @next/next/no-img-element
        <img className="op-beeld" src={beeld} alt={beeldAlt} width={2400} height={506} fetchPriority="high" />
      ) : null}
      <div className="op-band">
        <div className="pi-container op-tekst">
          <h1 className="op-kop">{kop}</h1>
          {tekst ? <p className="op-sub">{tekst}</p> : null}
          {knopLabel && knopUrl ? (
            <Link className="op-knop" href={knopUrl}>
              {knopLabel}
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
