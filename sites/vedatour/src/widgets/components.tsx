import { Markdown, type WidgetViewers } from "@imprint/runtime-admin";
import { eventsViewers } from "@imprint/plugin-events";
import { standardViewers } from "@imprint/widgets-standard/viewers";
import { Opening, type OpeningProps } from "@/components/opening";

/** Widget type name → viewer, for every widget in ./registry.ts. */
export const widgetComponents: WidgetViewers = {
  hero: standardViewers.hero,
  // Running text open on the page, without the standard frame; the title is a real section heading.
  text: ({ config }) => {
    const { title, markdown } = config as { title?: string; markdown: string };
    return (
      <section>
        {title ? <h2>{title}</h2> : null}
        <div className="markdown">
          <Markdown>{markdown}</Markdown>
        </div>
      </section>
    );
  },
  accordion: standardViewers.accordion,
  callout: standardViewers.callout,
  image: standardViewers.image,
  gallery: standardViewers.gallery,
  video: standardViewers.video,
  divider: standardViewers.divider,
  quote: standardViewers.quote,
  cards: standardViewers.cards,
  buttons: standardViewers.buttons,
  mediatext: standardViewers.mediatext,
  testimonial: standardViewers.testimonial,
  embed: standardViewers.embed,
  ...eventsViewers,
  opening: ({ config }) => <Opening {...(config as OpeningProps)} />,
};
