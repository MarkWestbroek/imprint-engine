import Link from "next/link";
import { languageName } from "@imprint/runtime-admin";
import { textsFor } from "@/lib/texts";

/**
 * The language choice in the header: a short code per language, with its own
 * name for screen readers. The current one is marked, not linked; a language
 * without this page links to its start page (`data-untranslated`). No cookie.
 */
export function LanguageChoice({ links, current }: { links: { locale: string; href: string; translated: boolean }[]; current: string }) {
  return (
    <nav aria-label={textsFor(current).language} className="vt-lang">
      {links.map(({ locale, href, translated }) =>
        locale === current ? (
          <span key={locale} aria-current="true" lang={locale} title={languageName(locale)}>
            {locale.toUpperCase()}
          </span>
        ) : (
          <Link key={locale} href={href} hrefLang={locale} lang={locale} title={languageName(locale)} aria-label={languageName(locale)} data-untranslated={translated ? undefined : ""}>
            {locale.toUpperCase()}
          </Link>
        )
      )}
    </nav>
  );
}
