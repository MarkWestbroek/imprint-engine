import Link from "next/link";
import { imgProps, type ResolvedMedia } from "@imprint/runtime-admin";
import type { Film, LiedjesConfig, OpeningConfig } from "@/widgets/registry";
import { PlayIcon } from "@/components/play-icon";

/** The three widgets of "De draad": server-only, SVG and CSS, no client code. */

type Beeld = ResolvedMedia | null;

/** An image field resolved by the viewer; the widget's own alt text wins over the library's. */
function Plaatje({ media, alt, sizes, eager }: { media: ResolvedMedia; alt?: string; sizes: string; eager?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- the media library makes its own sizes (srcset)
    <img {...imgProps(media, sizes)} alt={alt ?? media.alt ?? ""} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} />
  );
}

/** The film a page opens with: its picture across the full width, under the header. */
export function Opening({ config, media }: { config: Omit<OpeningConfig, "titel" | "beeld"> & { titel: string }; media: Beeld }) {
  return (
    <section className="ld-vol ld-opening" data-boven={config.onderKop}>
      <div className="ld-opening-beeld">{media && <Plaatje media={media} alt={config.alt} sizes="100vw" eager />}</div>
      <div className="ld-container ld-opening-rij">
        <div>
          <h1>{config.titel}</h1>
          {config.tekst && <p>{config.tekst}</p>}
        </div>
        {config.url && (
          <Link href={config.url} className="ld-knop">
            <PlayIcon /> {config.knop}
          </Link>
        )}
      </div>
    </section>
  );
}

/** Where the thread runs, in % of the width: beside the picture, on either side of the middle. */
const LINKS = 45.5;
const RECHTS = 54.5;

/**
 * The thread through film `index` of `count`: it enters where the previous
 * film left it, swings to the gap between picture and text, and curls off
 * after the last one. Each film draws its own piece, so films can be added
 * or taken away without measuring anything.
 */
export function threadPath(index: number, count: number): string {
  const x = index % 2 === 0 ? RECHTS : LINKS;
  const from = index === 0 ? 76 : index % 2 === 0 ? LINKS : RECHTS;
  const enter = `M${from} 0 C${from} 12 ${x} 4 ${x} 18`;
  return index === count - 1 ? `${enter} C${x} 50 ${x + 1} 74 ${x} 86 C${x - 0.5} 94 ${x - 3} 98 ${x - 6} 100` : `${enter} C${x + 1} 45 ${x - 1} 70 ${x} 100`;
}

/** Films below each other, picture left and right in turn, with the thread of light between them. */
export function Draad({ films, media }: { films: Film[]; media: Beeld[] }) {
  return (
    <div>
      {films.map((film, i) => {
        const beeld = media[i];
        return (
          <article key={`${film.titel}-${i}`} className={i % 2 ? "ld-film is-gespiegeld" : "ld-film"}>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <path className="ld-gloed" d={threadPath(i, films.length)} />
              <path className="ld-lijn" d={threadPath(i, films.length)} />
            </svg>
            {/* The link in the text leads to the same page; one of the two is enough for keyboard and screen reader. */}
            {film.url ? (
              <Link href={film.url} className="ld-film-beeld" tabIndex={-1} aria-hidden="true">
                {beeld && <Plaatje media={beeld} alt="" sizes="(min-width: 760px) 600px, 100vw" />}
              </Link>
            ) : (
              <div className="ld-film-beeld">{beeld && <Plaatje media={beeld} alt={film.alt} sizes="(min-width: 760px) 600px, 100vw" />}</div>
            )}
            <div className="ld-film-tekst">
              <h2>{film.titel}</h2>
              {film.soort && <p className="ld-film-soort">{film.soort}</p>}
              {film.tekst && <p>{film.tekst}</p>}
              {film.url && (
                <Link href={film.url} className="ld-link" aria-label={`${film.knop}: ${film.titel}`}>
                  {film.knop}
                </Link>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

/** The songs, on a darker band; a song without a page shows its note, such as "de film komt nog". */
export function Liedjes({ config }: { config: LiedjesConfig }) {
  return (
    <section className="ld-vol ld-zingen">
      <div className="ld-container ld-zingen-rij">
        <div>
          <h2>{config.titel}</h2>
          {config.tekst && <p>{config.tekst}</p>}
        </div>
        <ul>
          {config.liedjes.map((lied) => (
            <li key={lied.titel}>
              {lied.url ? (
                <Link href={lied.url} className="ld-lied">
                  <span>{lied.titel}</span>
                  {lied.noot ? <small>{lied.noot}</small> : <PlayIcon />}
                </Link>
              ) : (
                <div className="ld-lied">
                  <span>{lied.titel}</span>
                  {lied.noot && <small>{lied.noot}</small>}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
