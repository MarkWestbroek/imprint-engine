import type { Metadata } from "next";
import { readOpts } from "@imprint/runtime-admin";
import { PageView } from "@/components/page-view";
import { store } from "@/lib/content";

/** The home page is the page `home` from the store, like every other page. */

/** The order of the films follows the calendar (src/lib/jaarfeesten.ts): render again every hour. */
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  const page = await store.getPage("home");
  return page?.description ? { description: page.description } : {};
}

export default async function Home() {
  const page = await store.getPage("home", await readOpts());
  if (!page) {
    return (
      <>
        <h1>lichtdraad</h1>
        <p>Er is nog geen startpagina. Maak in de admin een pagina met de slug <code>home</code>.</p>
      </>
    );
  }
  return <PageView page={page} />;
}
