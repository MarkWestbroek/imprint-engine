import { readOpts } from "@imprint/runtime-admin";
import { menuToNav, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { store } from "@/lib/content";

/** The public site: header with the "main" menu, the page, the footer. */
export default async function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const menu = await store.getMenu("main", await readOpts());
  return (
    <div className="ld-site">
      <SiteHeader nav={menuToNav(menu)} />
      <main className="ld-main">
        <article className="ld-container ld-page">{children}</article>
      </main>
      <SiteFooter />
    </div>
  );
}
