import { imgProps, Markdown, resolveMedia, type WidgetViewers } from "@imprint/runtime-admin";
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
  opening: async ({ config, ctx }) => {
    const { image, ...props } = config as OpeningProps & { image?: string };
    // A library asset becomes its public URL with its scaled copies and alt text.
    const media = image ? await resolveMedia(ctx, image) : null;
    return <Opening {...props} portrait={media ? { ...imgProps(media, "(min-width: 860px) 340px, 200px"), alt: media.alt ?? "" } : null} />;
  },
};
