import type { Metadata } from "next";
import { SearchPage } from "@imprint/runtime-admin";
import { Shell } from "@/components/site-chrome";
import { imprint, store } from "@/lib/content";

/** Search the handbook: the engine's standard search page over the wiki pages. Per request (the query is in the URL). */
export const metadata: Metadata = { title: "Zoeken", robots: { index: false } };

type Props = { searchParams: Promise<{ q?: string }> };

export default async function Search({ searchParams }: Props) {
  const { q = "" } = await searchParams;
  const definitions = imprint.contentTypes.registry.definitions().filter((d) => d.name === "wiki-page");
  return (
    <Shell>
      <div className="help-search">
        <SearchPage definitions={definitions} store={store} q={q} action="/zoeken" log={imprint.users} locale={imprint.uiLocale} />
      </div>
    </Shell>
  );
}
