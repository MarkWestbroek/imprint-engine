import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Markdown } from "@imprint/runtime-admin";
import type { PluginCatalogConfig } from "./registry";

/**
 * Viewer of the `plugins` widget (/plugins): a card per plugin. The card's id
 * is the plugin's name, so the gallery's tags (./showcase.tsx) land on it; a
 * plugin no live site runs yet says so instead of listing sites.
 */
export function PluginCatalogWidget({ config }: { config: PluginCatalogConfig }) {
  return (
    <section className="plugcat">
      {config.title && <h2 className="eyebrow">{config.title}</h2>}
      {config.intro && <p className="plugcat-intro">{config.intro}</p>}
      <div className="plugcat-grid">
        {config.items.map((item) => (
          <article className="plugcat-card" id={item.name} key={item.name}>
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
                        <li key={site}>
                          <Link href="/gemaakt-met">{site}</Link>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    "nog geen live site"
                  )}
                </dd>
              </div>
            </dl>
            {item.source && (
              <a className="plugcat-source" href={item.source}>
                Bekijk de code <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}
