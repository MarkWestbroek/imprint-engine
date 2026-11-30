import type { WidgetViewers } from "@imprint/runtime-admin";
import { standardViewers } from "@imprint/widgets-standard/viewers";
import { DaasHero, DaasPrivacy, DaasStappen, type DaasHeroProps, type DaasPrivacyProps, type DaasStappenProps } from "@/components/home-widgets";

/** Widget type name → viewer, for every widget in ./registry.ts. */
export const widgetComponents: WidgetViewers = {
  hero: standardViewers.hero,
  text: standardViewers.text,
  callout: standardViewers.callout,
  cards: standardViewers.cards,
  buttons: standardViewers.buttons,
  accordion: standardViewers.accordion,
  image: standardViewers.image,
  mediatext: standardViewers.mediatext,
  divider: standardViewers.divider,
  quote: standardViewers.quote,
  "daas-hero": ({ config }) => <DaasHero {...(config as DaasHeroProps)} />,
  "daas-stappen": ({ config }) => <DaasStappen {...(config as DaasStappenProps)} />,
  "daas-privacy": ({ config }) => <DaasPrivacy {...(config as DaasPrivacyProps)} />,
};
