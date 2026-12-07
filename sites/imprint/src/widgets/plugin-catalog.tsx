import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { imgProps, Markdown, resolveMedia, type WidgetContext } from "@imprint/runtime-admin";
import type { PluginCatalogConfig } from "./registry";

/**
 * Viewer of the `plugins` widget (/plugins): a card per plugin. The card's id
 * is the plugin's name, so the gallery's tags (./showcase.tsx) land on it; a
 * plugin no live site runs yet says so instead of listing sites. A site with
 * a url links straight to where the plugin is at work there.
 */
export async function PluginCatalogWidget({ config, ctx }: { config: PluginCatalogConfig; ctx: WidgetContext }) {
  const items = await Promise.all(
    config.items.map(async (item) => ({ ...item, media: item.image ? await resolveMedia(ctx, item.image) : null }))
  );
  return (
    <section className="plugcat">
      {config.title && <h2 className="eyebrow">{config.title}</h2>}
      {config.intro && <p className="plugcat-intro">{config.intro}</p>}
      <div className="plugcat-grid">
        {items.map((item) => (
          <article className="plugcat-card" id={item.name} key={item.name}>
            {item.media && (
              <a className="plugcat-shot" href={item.media.src} aria-label={`${item.title}: het beeld op volle grootte`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- public/ path or library asset, no loader config */}
                <img {...imgProps(item.media, "(min-width: 760px) 50vw, 100vw")} alt={item.imageAlt} loading="lazy" />
              </a>
            )}
            <p className="plugcat-name">{item.name}</p>
            <h3>{item.title}</h3>
            {item.tagline && <p className="plugcat-tagline">{item.tagline}</p>}
            {item.markdown && (
              <div className="markdown">
                <Markdown>{item.markdown}</Markdown>
              </div>
            )}
            {item.brings.length > 0 && (
              <ul className="plugcat-brings">
                {item.brings.map((thing) => (
                  <li key={thing}>{thing}</li>
                ))}
              </ul>
            )}
            <dl className="plugcat-facts">
              <div>
                <dt>In gebruik op</dt>
                <dd>
                  {item.sites.length ? (
                    <ul className="showcase-tags">
                      {item.sites.map((site) => (
                        <li key={site.name}>
                          {site.url ? (
                            <a href={site.url} title={site.url.replace(/^https?:[/][/]/, "")}>
                              {site.name} <ArrowUpRight size={12} aria-hidden="true" />
                            </a>
                          ) : (
                            <Link href="/gemaakt-met">{site.name}</Link>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    "nog geen live site"
                  )}
                </dd>
              </div>
            </dl>
            {(item.tryUrl || item.source) && (
              <p className="plugcat-links">
                {item.tryUrl && (
                  <a className="plugcat-source" href={item.tryUrl}>
                    Probeer het in de demo <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                )}
                {item.source && (
                  <a className="plugcat-source" href={item.source}>
                    Bekijk de code <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                )}
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
