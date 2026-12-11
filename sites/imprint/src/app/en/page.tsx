import type { Metadata } from "next";
import { localizedSite } from "@imprint/content-core";
import { store } from "@/lib/content";
import { fixedAlternates } from "@/lib/locale";
import { HomeView } from "@/views/home";

const LOCALE = "en";

export async function generateMetadata(): Promise<Metadata> {
  const site = localizedSite(await store.getSiteConfig(), LOCALE);
  // Absolute: the root layout's template would add the site name a second time.
  return { title: { absolute: `${site.name} — ${site.tagline}` }, alternates: await fixedAlternates("home", LOCALE) };
}

export default function EnglishHome() {
  return <HomeView locale={LOCALE} />;
}
