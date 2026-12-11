import type { WidgetViewers } from "@imprint/runtime-admin";
import { standardViewers } from "@imprint/widgets-standard/viewers";
import { Markdown } from "@imprint/runtime-admin";
import { contactAction } from "@/app/contact-action";
import { ContactForm } from "@/components/contact-form";
import { Opening, type OpeningProps } from "@/components/opening";
import type { ContactTaal } from "@/lib/contact-teksten";
import { LEEFTIJD_CODE, leeftijd, leeftijdNaarCode } from "@/lib/leeftijd";

/**
 * Inline code `leeftijd:1969` (from `{{leeftijd:1969}}`) becomes an age, worked out here on the
 * server: only the number reaches the page, never the date (a client component would get the date
 * as a prop, in the page source). The pages revalidate daily, so the age moves on by itself.
 * Other inline code stays code.
 */
const tekstOnderdelen = {
  code: ({ children }: { children?: React.ReactNode }) => {
    const m = typeof children === "string" ? LEEFTIJD_CODE.exec(children) : null;
    return m ? <>{leeftijd(m[1]!, new Date())}</> : <code>{children}</code>;
  },
};

/** Widget type name → viewer, for every widget in ./registry.ts. */
export const widgetComponents: WidgetViewers = {
  hero: standardViewers.hero,
  // Running text open on the page, without the standard frame; the title is a real section heading.
  // `{{leeftijd:YYYY[-MM[-DD]]}}` in the text is an age on the day of the visit (lib/leeftijd.ts).
  text: ({ config }) => {
    const { title, markdown } = config as { title?: string; markdown: string };
    return (
      <section className="pi-tekst">
        {title ? <h2>{title}</h2> : null}
        <Markdown components={tekstOnderdelen}>{leeftijdNaarCode(markdown)}</Markdown>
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
  tabs: standardViewers.tabs,
  cards: standardViewers.cards,
  buttons: standardViewers.buttons,
  toc: standardViewers.toc,
  timeline: standardViewers.timeline,
  mediatext: standardViewers.mediatext,
  testimonial: standardViewers.testimonial,
  embed: standardViewers.embed,
  opening: ({ config }) => <Opening {...(config as OpeningProps)} />,
  contact: ({ config, ctx }) => {
    const { title, intro, anker, taal } = config as { title: string; intro?: string; anker: string; taal: ContactTaal };
    return (
      <section id={anker} lang={taal} className="scroll-mt-6 rounded-xl border border-line bg-surface p-5">
        <h2>{title}</h2>
        {intro ? (
          <div className="markdown mt-3">
            <Markdown>{intro}</Markdown>
          </div>
        ) : null}
        <div className="mt-5 max-w-xl">
          <ContactForm action={contactAction} page={`/${ctx.page?.slug ?? ""}`} taal={taal} />
        </div>
      </section>
    );
  },
};
