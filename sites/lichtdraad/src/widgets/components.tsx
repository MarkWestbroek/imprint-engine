import { Markdown, resolveMedia, resolveMediaAll, type WidgetViewers } from "@imprint/runtime-admin";
import { standardViewers } from "@imprint/widgets-standard/viewers";
import { Draad, Liedjes, Opening } from "@/components/draad";
import { filmsOpKalender } from "@/lib/films";
import { JAARFEESTEN } from "@/lib/jaarfeesten";
import type { DraadConfig, FilmConfig, LiedjesConfig, OpeningConfig } from "./registry";

const Video = standardViewers.video!;
const Score = standardViewers.score!;

/** Widget type name → viewer, for every widget in ./registry.ts. */
export const widgetComponents: WidgetViewers = {
  hero: standardViewers.hero,
  // Running text and films open on the page, without the standard card around them.
  text: ({ config }) => {
    const { title, markdown } = config as { title?: string; markdown: string };
    return (
      <section className="ld-tekst">
        {title ? <h2>{title}</h2> : null}
        <div className="markdown">
          <Markdown>{markdown}</Markdown>
        </div>
      </section>
    );
  },
  table: standardViewers.table,
  accordion: standardViewers.accordion,
  callout: standardViewers.callout,
  image: standardViewers.image,
  gallery: standardViewers.gallery,
  carousel: standardViewers.carousel,
  album: standardViewers.album,
  video: (props) => (
    <div className="ld-video">
      <Video {...props} />
    </div>
  ),
  audio: standardViewers.audio,
  score: (props) => (
    <div className="ld-video">
      <Score {...props} />
    </div>
  ),
  divider: standardViewers.divider,
  quote: standardViewers.quote,
  tabs: standardViewers.tabs,
  cards: standardViewers.cards,
  buttons: standardViewers.buttons,
  toc: standardViewers.toc,
  breadcrumb: standardViewers.breadcrumb,
  file: standardViewers.file,
  pdf: standardViewers.pdf,
  timeline: standardViewers.timeline,
  mediatext: standardViewers.mediatext,
  people: standardViewers.people,
  embed: standardViewers.embed,
  // On the film's own page only this line; the rest is for the lists.
  film: ({ config }) => {
    const { soort, jaarfeest } = config as FilmConfig;
    return <p className="ld-film-soort">{[soort, jaarfeest && JAARFEESTEN[jaarfeest].naam].filter(Boolean).join(" · ") || "Film"}</p>;
  },
  opening: async ({ config, ctx }) => {
    const c = config as OpeningConfig;
    if (c.titel) return <Opening config={{ ...c, titel: c.titel }} media={c.beeld ? await resolveMedia(ctx, c.beeld) : null} />;
    const [film] = await filmsOpKalender(ctx);
    if (!film) return null;
    const { titel, tekst, knop, url } = film;
    const alt = film.openingBeeld ? film.openingAlt : film.alt;
    return <Opening config={{ onderKop: c.onderKop, titel, tekst, knop, url, alt }} media={await resolveMedia(ctx, film.openingBeeld ?? film.beeld)} />;
  },
  draad: async ({ config, ctx }) => {
    const c = config as DraadConfig;
    const films = c.films.length ? c.films : (await filmsOpKalender(ctx)).slice(c.zonderEerste ? 1 : 0);
    return <Draad films={films} media={await resolveMediaAll(ctx, films.map((f) => f.beeld))} />;
  },
  liedjes: async ({ config, ctx }) => {
    const c = config as LiedjesConfig;
    const liedjes = c.liedjes.length ? c.liedjes : (await filmsOpKalender(ctx)).filter((f) => f.liedje).map(({ titel, url }) => ({ titel, url }));
    return <Liedjes config={{ ...c, liedjes }} />;
  },
};
