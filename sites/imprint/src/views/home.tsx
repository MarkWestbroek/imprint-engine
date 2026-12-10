import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { messagesFor } from "@imprint/content-core";
import { BrandMark } from "@/components/brand-mark";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { fixedLanguageLinks, href } from "@/lib/locale";
import { homeTexts } from "@/texts/home";

/** The start page, in `locale` (/ and /en). */
export function HomeView({ locale }: { locale: string }) {
  const t = messagesFor(homeTexts, locale);
  const targets = ["mogelijkheden", "gemaakt-met", "over"];
  return (
    <>
      <SiteHeader locale={locale} languages={fixedLanguageLinks("home")} />
      <main>
        <section className="hero">
          <div className="hero-grid" aria-hidden="true" />
          <div className="hero-stamp" aria-hidden="true">
            <BrandMark />
          </div>
          <p className="kicker reveal">{t.kicker}</p>
          <h1 className="reveal reveal-delay-1">{t.title} <em>{t.titleAccent}</em></h1>
          <p className="hero-copy reveal reveal-delay-2">{t.copy}</p>
          <div className="hero-actions reveal reveal-delay-3">
            <Link className="button button-primary" href={href(locale, "mogelijkheden")}>
              {t.discover} <ArrowRight size={17} />
            </Link>
            <a className="text-link" href="https://demo.imprint-engine.nl/probeer">
              {t.tryIt} <ArrowUpRight size={16} />
            </a>
          </div>
          <div className="hero-proof reveal reveal-delay-3">
            {t.proof.map((line) => (
              <span key={line}><Check size={15} /> {line}</span>
            ))}
          </div>
        </section>

        <section className="route-cards" aria-label={t.cardsLabel}>
          {t.cards.map((card, i) => (
            <Link href={href(locale, targets[i]!)} key={card.title}>
              <span>{String(i + 1).padStart(2, "0")}</span><h2>{card.title}</h2><p>{card.copy}</p><ArrowRight />
            </Link>
          ))}
        </section>
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}
