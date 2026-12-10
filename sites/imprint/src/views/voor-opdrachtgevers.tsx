import { readFileSync } from "node:fs";
import path from "node:path";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Download } from "lucide-react";
import { messagesFor } from "@imprint/content-core";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { fixedLanguageLinks } from "@/lib/locale";
import { clientsTexts } from "@/texts/voor-opdrachtgevers";

/** The same document in three languages; the AI assistant answers in its user's language anyway. */
const DOWNLOADS = [
  { href: "/voor-opdrachtgevers.md", lang: "nl", label: "Nederlands" },
  { href: "/voor-opdrachtgevers.en.md", lang: "en", label: "English" },
  { href: "/voor-opdrachtgevers.pl.md", lang: "pl", label: "Polski" },
];

/**
 * "Een website laten bouwen met Imprint", in `locale`: what Imprint can and
 * cannot do, for people who want a site and for the AI assistant that helps
 * them write the requirements. One source per language under public/
 * (voor-opdrachtgevers.md, .en.md), served as-is (for a Claude project) and
 * rendered here. The page's own language comes first in the downloads.
 */
export function ClientsView({ locale }: { locale: string }) {
  const t = messagesFor(clientsTexts, locale);
  const source = readFileSync(path.join(process.cwd(), "public", t.file), "utf8");
  // The title and intro line come from the page hero; the rest from the file.
  const body = source.replace(/^# .*\n+(\*[^\n]*\n[^\n]*\*\n+)?/, "");
  const downloads = [...DOWNLOADS].sort((a, b) => Number(b.lang === locale) - Number(a.lang === locale));
  return (
    <>
      <SiteHeader locale={locale} languages={fixedLanguageLinks("voor-opdrachtgevers")} />
      <main className="page-main">
        <section className="page-hero">
          <div className="hero-grid" aria-hidden="true" />
          <p className="kicker">{t.hero.kicker}</p>
          <h1>{t.hero.title}</h1>
          <p>{t.hero.copy}</p>
        </section>
        <div className="content-page">
          <aside className="assistant-note">
            <p>
              <strong>{t.noteLead}</strong> {t.note}
            </p>
            <div className="assistant-downloads">
              {downloads.map((d) => (
                <a key={d.href} className="button button-dark" href={d.href} download hrefLang={d.lang}>
                  <Download size={16} /> {d.label}
                </a>
              ))}
            </div>
          </aside>
          <article className="markdown">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{body}</ReactMarkdown>
          </article>
        </div>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
