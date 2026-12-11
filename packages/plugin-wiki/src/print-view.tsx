import Link from "next/link";
import type { ReactNode } from "react";
import { Markdown, PrintButton } from "@imprint/runtime-admin";
import { bookOrder, introOf } from "./book";
import type { Wiki, WikiFolder, WikiPage } from "./schemas";

/**
 * The whole wiki as one document (`/<wiki>/print`), to print or save as PDF
 * through the browser: title, table of contents, then every page in the
 * order of the tree. A chapter starts on a new sheet (data-print="page"):
 * a top-level entry, or the level below when the wiki has one top folder; the buttons and the way back stay off paper.
 *
 * With `part` (a folder) it is that part of the wiki only
 * (`/<wiki>/print/<folder>`): the folder is the title, its introduction opens
 * the document, and the contents are what is in and below it. The table of
 * contents offers each folder as a document of its own (off paper).
 */

const headingClass = ["text-2xl font-semibold tracking-tight", "text-xl font-semibold", "text-lg font-semibold"];
const Heading = ({ depth, id, children }: { depth: number; id: string; children: ReactNode }) => {
  const Tag = (["h2", "h3", "h4"] as const)[Math.min(depth, 2)]!;
  return (
    <Tag id={id} className={headingClass[Math.min(depth, 2)]}>
      {children}
    </Tag>
  );
};

export function WikiPrintView({
  wiki,
  folders,
  pages,
  backHref,
  printHref,
  part,
  extra,
}: {
  wiki: Wiki;
  folders: WikiFolder[];
  pages: WikiPage[];
  backHref: string;
  /** The print version of the whole wiki; a folder's own is `<printHref>/<folder slug>`. */
  printHref: string;
  /** Only this folder and what is below it. */
  part?: WikiFolder;
  /** What the site hangs under each page (its annotations), when the wiki's setting says so. */
  extra?: (item: { type: string; slug: string }) => ReactNode;
}) {
  const book = bookOrder(folders, pages, part?.slug);
  const intro = part ? introOf(part, pages) : null;
  // A wiki in one top folder (one big chapter) breaks pages at the level below it.
  const chapter = book.filter((e) => e.depth === 0).length === 1 ? 1 : 0;
  return (
    <div data-print-annotations={extra ? "" : undefined} className="mx-auto max-w-[var(--wiki-article-width,48rem)]">
      <div data-print="hide" className="mb-8 flex items-center justify-between gap-4 rounded-md border border-line bg-surface px-4 py-3 text-sm">
        <span className="flex items-center gap-4">
          <Link href={backHref} className="text-muted hover:text-foreground hover:underline">
            ← Terug naar de wiki
          </Link>
          {part && (
            <Link href={printHref} className="text-muted hover:text-foreground hover:underline">
              Hele wiki afdrukken
            </Link>
          )}
        </span>
        <span className="flex items-center gap-3">
          <span className="text-muted">Kies in het afdrukvenster &quot;Opslaan als PDF&quot;.</span>
          <PrintButton className="rounded-md bg-accent px-3 py-1.5 font-medium text-background hover:opacity-90" />
        </span>
      </div>

      <header>
        {part && <p className="eyebrow">{wiki.title}</p>}
        <h1 className="text-4xl font-semibold tracking-tight">{part ? part.title : wiki.title}</h1>
        {!part && wiki.description && <p className="mt-2 text-lg text-muted">{wiki.description}</p>}
      </header>

      {intro?.body && (
        <div className="mt-6">
          <Markdown>{intro.body}</Markdown>
        </div>
      )}
      {intro && extra?.({ type: "wiki-page", slug: intro.slug })}

      {book.length > 0 && (
        <nav aria-label="Inhoud" className="mt-8">
          <h2 className="eyebrow">Inhoud</h2>
          <ol className="mt-2 space-y-1 text-sm">
            {book.map((e) => {
              const id = e.kind === "folder" ? `f-${e.folder.slug}` : `p-${e.page.slug}`;
              const title = e.kind === "folder" ? e.folder.title : e.page.title;
              return (
                <li key={id} style={{ paddingLeft: `${e.depth * 1.25}rem` }} className={e.kind === "folder" ? "font-medium" : undefined}>
                  <a href={`#${id}`} className="hover:underline">
                    {title}
                  </a>
                  {e.kind === "folder" && (
                    <Link
                      data-print="hide"
                      href={`${printHref}/${e.folder.slug}`}
                      className="ml-2 text-xs font-normal text-muted underline-offset-2 hover:text-foreground hover:underline"
                    >
                      alleen dit deel
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      {book.map((e) => {
        if (e.kind === "folder") {
          return (
            <section key={`f-${e.folder.slug}`} data-print={e.depth === chapter ? "page" : undefined} className="mt-12">
              <Heading depth={e.depth} id={`f-${e.folder.slug}`}>
                {e.folder.title}
              </Heading>
              {e.intro?.body && (
                <div className="mt-4">
                  <Markdown>{e.intro.body}</Markdown>
                </div>
              )}
              {e.intro && extra?.({ type: "wiki-page", slug: e.intro.slug })}
            </section>
          );
        }
        return (
          <section key={`p-${e.page.slug}`} data-print={e.depth === chapter ? "page" : undefined} className="mt-10">
            <Heading depth={e.depth} id={`p-${e.page.slug}`}>
              {e.page.title}
            </Heading>
            <div className="mt-4">
              <Markdown>{e.page.body}</Markdown>
            </div>
            {extra?.({ type: "wiki-page", slug: e.page.slug })}
          </section>
        );
      })}
    </div>
  );
}
