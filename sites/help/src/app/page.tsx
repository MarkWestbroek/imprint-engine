import Link from "next/link";
import { getWiki, getWikiTree, wikiPageHref } from "@imprint/plugin-wiki";
import { SearchBox, Shell } from "@/components/site-chrome";
import { imprint } from "@/lib/content";

/**
 * The start page: what this is, a search box, and the handbook's folders with
 * their pages. Top-level folders are the blocks; a sub-folder is a heading
 * inside its block. Prerendered; the build that imports the handbook renders it.
 */
const WIKI = "handleiding";

export default async function Home() {
  const store = imprint.writableStore;
  const wiki = store ? await getWiki(store, WIKI) : null;
  const tree = store && wiki ? await getWikiTree(store, WIKI) : { folders: [], pages: [] };
  const top = tree.folders.filter((f) => !f.parent);
  const pagesIn = (folder: string) => tree.pages.filter((p) => p.folder === folder);
  const href = (p: (typeof tree.pages)[number]) => wikiPageHref(p, tree.folders);

  return (
    <Shell>
      <section className="help-hero">
        <p className="eyebrow">Handleiding</p>
        <h1>Wat wil je doen?</h1>
        <p>
          Alles wat je als redacteur met Imprint doet: pagina&apos;s bouwen in de studio, inhoud beheren, de plugins voor
          leden, en per site wat daar anders is.
        </p>
        <SearchBox big />
      </section>

      {top.length === 0 ? (
        <p className="help-empty">De handleiding is nog niet geïmporteerd (zie sites/help/README.md).</p>
      ) : (
        <section className="help-folders" aria-label="Hoofdstukken">
          {top.map((folder) => (
            <article key={folder.slug} className="help-folder">
              <h2>{folder.title}</h2>
              <ul>
                {pagesIn(folder.slug).map((p) => (
                  <li key={p.slug}>
                    <Link href={href(p)}>{p.title}</Link>
                  </li>
                ))}
              </ul>
              {tree.folders
                .filter((sub) => sub.parent === folder.slug)
                .map((sub) => (
                  <div key={sub.slug}>
                    <h3>{sub.title}</h3>
                    <ul>
                      {pagesIn(sub.slug).map((p) => (
                        <li key={p.slug}>
                          <Link href={href(p)}>{p.title}</Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
            </article>
          ))}
        </section>
      )}
    </Shell>
  );
}
