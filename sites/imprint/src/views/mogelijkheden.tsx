import { ArrowUpRight, Blocks, GitBranch, History, LayoutDashboard, Palette, PanelsTopLeft, ShieldCheck, Sparkles, Workflow } from "lucide-react";
import { messagesFor } from "@imprint/content-core";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { fixedLanguageLinks } from "@/lib/locale";
import { featuresTexts } from "@/texts/mogelijkheden";

const capabilityIcons = [PanelsTopLeft, Workflow, History, GitBranch];
const principleIcons = [ShieldCheck, Palette, GitBranch];

/** /mogelijkheden, in `locale`. */
export function FeaturesView({ locale }: { locale: string }) {
  const t = messagesFor(featuresTexts, locale);
  return <><SiteHeader locale={locale} languages={fixedLanguageLinks("mogelijkheden")} /><main className="page-main">
    <section className="page-hero"><div className="hero-grid" aria-hidden="true" /><p className="kicker">{t.hero.kicker}</p><h1>{t.hero.title}</h1><p>{t.hero.copy}</p></section>
    <section className="studio-band compact-band">
      <div className="section-intro light"><p className="kicker">{t.studio.kicker}</p><h2>{t.studio.title}</h2><p>{t.studio.copy}</p></div>
      <a className="button button-primary studio-try" href="https://demo.imprint-engine.nl/probeer">{t.studio.tryIt} <ArrowUpRight size={16} /></a>
      <div className="studio-scene" aria-label={t.scene.label}>
        <aside className="studio-rail"><div className="rail-dot active"><LayoutDashboard size={18} /></div><div className="rail-dot"><Blocks size={18} /></div><div className="rail-dot"><Palette size={18} /></div></aside>
        <div className="studio-panel"><div className="panel-top"><span>{t.scene.panel}</span><Sparkles size={16} /></div><div className="field-label">{t.scene.selected}</div><div className="field-value">{t.scene.widget}</div><div className="field-label">{t.scene.view}</div><div className="segmented"><span className="selected">{t.scene.grid}</span><span>{t.scene.list}</span></div><div className="field-label">{t.scene.count}</div><div className="range"><span /></div><button type="button">{t.scene.save}</button></div>
        <div className="studio-canvas"><div className="canvas-browser"><i /><i /><i /><span>{t.scene.address}</span></div><div className="canvas-page"><p>{t.scene.kicker}</p><h3>{t.scene.title}</h3><div className="canvas-products"><div><span>01</span><b>Fold chair</b></div><div><span>02</span><b>Arc lamp</b></div><div><span>03</span><b>Line table</b></div></div></div><div className="selection-label">{t.scene.selection}</div></div>
      </div>
    </section>
    <section className="capabilities"><div className="section-intro"><p className="kicker">{t.system.kicker}</p><h2>{t.system.title}</h2></div><div className="capability-list">{t.capabilities.map(({ title, copy }, i) => { const Icon = capabilityIcons[i]!; const number = String(i + 1).padStart(2, "0"); return <article key={number}><span className="cap-number">{number}</span><Icon className="cap-icon" size={25} strokeWidth={1.7} /><h3>{title}</h3><p>{copy}</p></article>; })}</div></section>
    <section className="principles"><p className="kicker">{t.principlesKicker}</p><div className="principle-grid">{t.principles.map(({ title, copy }, i) => { const Icon = principleIcons[i]!; return <article key={title}><Icon /><h3>{title}</h3><p>{copy}</p></article>; })}</div></section>
  </main><SiteFooter locale={locale} /></>;
}
