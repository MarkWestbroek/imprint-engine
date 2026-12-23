import type { Metadata } from "next";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { localeReadOptions } from "@imprint/content-core";
import { TicketForm, TICKETS_PREFIX } from "@imprint/plugin-betalingen";
import { EVENTS_PREFIX, listEvents } from "@imprint/plugin-events";
import { pluginPublicRoute } from "@imprint/runtime-admin";
import { pluginAction } from "@/app/admin/actions";
import { isInternal, PageView } from "@/components/page-view";
import { imprint, store } from "@/lib/content";
import { addressOf, alternatesOf, pageHref, pageReadOptions, pathPrefix, SITE, siteIn } from "@/lib/locale";

/**
 * Every address of the public site, in every language: the agenda plugin has
 * the first say (`/events`, `/nl/events/<slug>`), with the payments plugin for
 * tickets (`/tickets/order`), then the pages from the store. A page without a translation goes to the base language.
 */

// What is "coming" is judged at render time: a fresh render every hour moves past meetings along.
export const revalidate = 3600;

type Props = { params: Promise<{ slug?: string[] }> };

export async function generateStaticParams() {
  const fixed = [EVENTS_PREFIX, ...(await listEvents(store)).map((e) => `${EVENTS_PREFIX}/${e.slug}`), `${TICKETS_PREFIX}/order`, `${TICKETS_PREFIX}/ticket`, `${TICKETS_PREFIX}/demo`];
  const params: { slug: string[] }[] = [];
  for (const locale of SITE.locales) {
    const pages = await store.listPages(localeReadOptions(locale, SITE.defaultLocale));
    for (const slug of [...pages.map((p) => p.slug).filter((s) => !isInternal(s)), ...fixed]) {
      params.push({ slug: pageHref(locale, slug).split("/").filter(Boolean) });
    }
  }
  return params;
}

const pluginRoute = (locale: string, slug: string[]) =>
  pluginPublicRoute({
    imprint,
    slug,
    members: false,
    session: null,
    call: pluginAction,
    locale,
    pathPrefix: pathPrefix(locale),
    itemAction: ({ type, slug: item }) => (type === "event" ? <TicketForm kind="event" item={item} call={pluginAction} locale={locale} /> : null),
  });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, segments, page: slug } = addressOf((await params).slug);
  const site = await siteIn(locale);
  const hit = await pluginRoute(locale, segments);
  if (hit) return "render" in hit ? { ...hit.metadata, alternates: await alternatesOf(slug, locale) } : {};
  const page = isInternal(slug) ? null : await store.getPage(slug, await pageReadOptions(locale));
  if (!page) return {};
  return {
    title: slug === "home" ? { absolute: `${site.name} — ${site.tagline}` } : page.title,
    description: page.description || site.motto,
    alternates: await alternatesOf(slug, locale),
  };
}

export default async function SitePage({ params }: Props) {
  const { locale, segments, page: slug } = addressOf((await params).slug);
  // /en/… and /home are second addresses of what lives on the base address.
  if (segments[0] === SITE.defaultLocale) permanentRedirect(pageHref(SITE.defaultLocale, segments.slice(1).join("/")));
  if (segments[0] === "home") permanentRedirect(pageHref(locale, "home"));
  const hit = await pluginRoute(locale, segments);
  if (hit && "render" in hit) return hit.render;
  if (hit || isInternal(slug)) notFound();
  const page = await store.getPage(slug, await pageReadOptions(locale));
  if (page) return <PageView page={page} locale={locale} />;
  if (locale !== SITE.defaultLocale && (await store.getPage(slug, await pageReadOptions(SITE.defaultLocale)))) {
    redirect(pageHref(SITE.defaultLocale, slug));
  }
  notFound();
}
