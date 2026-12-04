import type { PublicRouteContext, PublicRouteResult } from "@imprint/runtime-admin";
import { Booking, BookingCreate, BookingManage } from "./booking";
import { CreateForm } from "./create-form";
import { bookingCreatePath, createPath } from "./href";
import { Manage } from "./manage";
import { Participate } from "./participate";
import { PRIVACY_POINTS } from "./texts";
import { W } from "./words";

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
 *
 * And the appointment pages (phase 4 step 3), in the same way:
 *
 *   /<prefix>/afspraakpagina   make one
 *   /<prefix>/afspraak         plan an appointment (link from the owner)
 *   /<prefix>/afspraakbeheer   manage (link from the mail)
 */
export function prikkerPublicRoute(prefix: string) {
  return async function route({ slug, call }: PublicRouteContext): Promise<PublicRouteResult | null> {
    if (slug[0] !== prefix || slug.length > 2) return null;
    const page = slug[1];
    const wrap = (children: React.ReactNode) => <section className="mx-auto max-w-3xl">{children}</section>;
    if (page === undefined) {
      return {
        render: (
          <section>
            <h1 className="text-[clamp(2rem,5vw,3.1rem)] font-bold leading-tight tracking-tight">{W.make}</h1>
            <p className="mt-2.5 mb-8 text-lg text-muted">Stel een paar momenten voor. Je krijgt een link voor de deelnemers en een eigen beheerlink.</p>
            <CreateForm call={call} prefix={prefix} />
            <p className="mt-10 border-t border-line pt-6 text-muted">
              Wil je dat mensen zelf een moment in jouw agenda kiezen?{" "}
              <a href={bookingCreatePath(prefix)} className="text-accent underline">
                Maak een afspraakpagina
              </a>
              .
            </p>
          </section>
        ),
        metadata: { title: W.make, description: "Samen een moment kiezen, zonder advertenties en zonder account voor de deelnemers." },
      };
    }
    if (page === "meedoen") return { render: wrap(<Participate call={call} prefix={prefix} />), metadata: { title: `${W.Noun}` } };
    if (page === "beheer") return { render: wrap(<Manage call={call} prefix={prefix} />), metadata: { title: `${W.manageTitle}` } };
    if (page === "afspraakpagina") {
      return {
        render: (
          <section>
            <h1 className="text-[clamp(2rem,5vw,3.1rem)] font-bold leading-tight tracking-tight">Maak een afspraakpagina</h1>
            <p className="mt-2.5 mb-8 max-w-2xl text-lg text-muted">
              Anderen kiezen zelf een vrije plek in jouw agenda. Jij krijgt het verzoek als uitnodiging in je mail en accepteert het daar. Bezoekers zien alleen wanneer er plek is.
            </p>
            <BookingCreate call={call} prefix={prefix} />
          </section>
        ),
        metadata: { title: "Maak een afspraakpagina", description: "Laat anderen een afspraak plannen op de vrije plekken van je agenda, zonder dat iemand in je agenda kan kijken of schrijven." },
      };
    }
    if (page === "afspraak") return { render: wrap(<Booking call={call} prefix={prefix} />), metadata: { title: "Afspraak plannen" } };
    if (page === "afspraakbeheer") return { render: wrap(<BookingManage call={call} prefix={prefix} />), metadata: { title: "Afspraakpagina beheren" } };
    if (page === "privacy") {
      return {
        render: wrap(
          <article className="space-y-6">
            <h1 className="text-3xl font-semibold tracking-tight">Privacy bij {W.nouns}</h1>
            {PRIVACY_POINTS.map((p) => (
              <section key={p.title}>
                <h2 className="text-xl font-semibold">{p.title}</h2>
                <p className="mt-1">{p.body}</p>
              </section>
            ))}
            <p>
              <a href={createPath(prefix)} className="text-accent underline">
                {W.make}
              </a>
            </p>
          </article>
        ),
        metadata: { title: `Privacy bij ${W.nouns}` },
      };
    }
    return null;
  };
}
