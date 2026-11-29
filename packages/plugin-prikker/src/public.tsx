import type { PublicRouteContext, PublicRouteResult } from "@imprint/runtime-admin";
import { CreateForm } from "./create-form";
import { createPath } from "./href";
import { Manage } from "./manage";
import { Participate } from "./participate";
import { PRIVACY_POINTS } from "./texts";

/**
 * The prikker's pages under its prefix. All four are the same for everyone
 * and prerender: the secrets sit after the `#` of the link, the islands read
 * them in the browser and ask the dispatcher. So nothing personal is ever in
 * the HTML, the page cache or the server's log.
 *
 *   /<prefix>           make a poll
 *   /<prefix>/meedoen   answer (link from the organiser)
 *   /<prefix>/beheer    manage (link from the mail)
 *   /<prefix>/privacy   what happens to the data
 */
export function prikkerPublicRoute(prefix: string) {
  return async function route({ slug, call }: PublicRouteContext): Promise<PublicRouteResult | null> {
    if (slug[0] !== prefix || slug.length > 2) return null;
    const page = slug[1];
    const wrap = (children: React.ReactNode) => <section className="mx-auto max-w-3xl">{children}</section>;
    if (page === undefined) {
      return {
        render: wrap(
          <>
            <h1 className="text-3xl font-semibold tracking-tight">Samen een moment prikken</h1>
            <p className="mt-2 mb-8 text-lg text-muted">Stel een paar momenten voor, stuur de link rond, en zie wanneer iedereen kan. Zonder advertenties, zonder account voor de deelnemers.</p>
            <CreateForm call={call} prefix={prefix} />
          </>
        ),
        metadata: { title: "Prikking maken", description: "Samen een moment kiezen, zonder advertenties en zonder account voor de deelnemers." },
      };
    }
    if (page === "meedoen") return { render: wrap(<Participate call={call} prefix={prefix} />), metadata: { title: "Prikking" } };
    if (page === "beheer") return { render: wrap(<Manage call={call} prefix={prefix} />), metadata: { title: "Prikking beheren" } };
    if (page === "privacy") {
      return {
        render: wrap(
          <article className="space-y-6">
            <h1 className="text-3xl font-semibold tracking-tight">Privacy bij prikkingen</h1>
            {PRIVACY_POINTS.map((p) => (
              <section key={p.title}>
                <h2 className="text-xl font-semibold">{p.title}</h2>
                <p className="mt-1">{p.body}</p>
              </section>
            ))}
            <p>
              <a href={createPath(prefix)} className="text-accent underline">
                Een prikking maken
              </a>
            </p>
          </article>
        ),
        metadata: { title: "Privacy bij prikkingen" },
      };
    }
    return null;
  };
}
