import { Markdown, resolveMedia, resolveMediaAll, type WidgetViewers } from "@imprint/runtime-admin";
import { standardViewers } from "@imprint/widgets-standard/viewers";
import { Draad, Liedjes, Opening } from "@/components/draad";
import type { Film, LiedjesConfig, OpeningConfig } from "./registry";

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
  opening: async ({ config, ctx }) => {
    const c = config as OpeningConfig;
    return <Opening config={c} media={await resolveMedia(ctx, c.beeld)} />;
  },
  draad: async ({ config, ctx }) => {
    const { films } = config as { films: Film[] };
    return <Draad films={films} media={await resolveMediaAll(ctx, films.map((f) => f.beeld))} />;
  },
  liedjes: ({ config }) => <Liedjes config={config as LiedjesConfig} />,
};
