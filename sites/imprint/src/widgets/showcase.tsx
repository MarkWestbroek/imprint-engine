import { ArrowUpRight, Lock } from "lucide-react";
import { imgProps, Markdown, resolveMedia, type WidgetContext } from "@imprint/runtime-admin";
import { widgetTextsFor } from "@/texts/widgets";
import type { ShowcaseConfig } from "./registry";

/** The address as a visitor reads it: no scheme, no trailing slash. */
const host = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

/**
 * Viewer of the `showcase` widget (/gemaakt-met): a card per site made with
 * Imprint. The screenshot links to the site; a site behind a login has no
 * link and says so. A plugin tag links to its card in the catalogue
 * (/plugins#<name>, ./plugin-catalog.tsx). The fixed texts, the status and
 * that link follow the page's language (ctx.locale, ctx.pathPrefix).
 */
export async function ShowcaseWidget({ config, ctx }: { config: ShowcaseConfig; ctx: WidgetContext }) {
  const t = widgetTextsFor(ctx.locale);
  const items = await Promise.all(
    config.items.map(async (item) => ({ ...item, media: item.image ? await resolveMedia(ctx, item.image) : null }))
  );
  return (
    <section className="showcase">
      {config.title && <h2 className="eyebrow">{config.title}</h2>}
      <div className="showcase-grid">
        {items.map((item) => {
          const shot = item.media ? (
            // eslint-disable-next-line @next/next/no-img-element -- public/ path or library asset, no loader config
            <img {...imgProps(item.media, "(min-width: 900px) 50vw, 100vw")} alt="" loading="lazy" />
          ) : (
            <span className="showcase-noshot">
              <Lock size={22} aria-hidden="true" />
            </span>
          );
          return (
            <article className="showcase-card" key={item.name}>
              {item.url ? (
                <a className="showcase-shot" href={item.url} aria-label={`${item.name}: ${host(item.url)}`}>
                  {shot}
                </a>
              ) : (
                <div className="showcase-shot">{shot}</div>
              )}
              <div className="showcase-body">
                <p className="showcase-meta">
                  <span className={`showcase-status is-${item.status.replace(" ", "-")}`}>{t.status[item.status]}</span>
                  {item.tagline}
                </p>
                <h3>{item.name}</h3>
                {item.markdown && (
                  <div className="markdown">
                    <Markdown>{item.markdown}</Markdown>
                  </div>
                )}
                <dl className="showcase-facts">
                  <div>
                    <dt>Plugins</dt>
                    <dd>
                      {item.plugins.length ? (
                        <ul className="showcase-tags">
                          {item.plugins.map((plugin) => (
                            <li key={plugin}>
                              <a href={`${ctx.pathPrefix ?? ""}/plugins#${plugin}`}>{plugin}</a>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        t.noPlugins
                      )}
                    </dd>
                  </div>
                  {item.theme && (
                    <div>
                      <dt>{t.theme}</dt>
                      <dd>{item.theme}</dd>
                    </div>
                  )}
                </dl>
                {item.url && (
                  <a className="showcase-link" href={item.url}>
                    {host(item.url)} <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
