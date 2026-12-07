import type { Metadata } from "next";
import { DEMO_MEMBERS } from "@/lib/demo";
import { memberLoginAction, visitorLoginAction } from "../account/actions";

export const metadata: Metadata = { title: "Probeer het zelf" };

type Props = { searchParams: Promise<{ fout?: string }> };

/**
 * The way in (docs/design/editor-demo.md §2): no account, no password. The
 * studio button makes a throwaway editor; the member buttons sign in as one
 * of the two demo members, so a second window can show what the other sees.
 */
export default async function TryPage({ searchParams }: Props) {
  const { fout } = await searchParams;
  return (
    <article className="cg-page">
      <h1>Probeer het zelf</h1>
      <p>
        Buurttuin De Wilg is verzonnen: een speeltuin om <a href="https://imprint-engine.nl">Imprint</a> uit te proberen. Je hebt
        geen account nodig. Alles wat je hier maakt, wordt elke nacht gewist.
      </p>
      {fout === "druk" && <p className="cg-error">Er zijn net veel bezoekers. Probeer het over een uur nog eens.</p>}
      {fout === "1" && <p className="cg-error">Inloggen lukte niet. Probeer het nog eens.</p>}
      <div className="demo-choices">
        <section className="demo-choice">
          <h2>Een pagina bouwen</h2>
          <p>
            Je wordt redacteur en komt in de studio, op de speelpagina. Zet er rijen, vakken en widgets op, kijk hoe het eruitziet en
            publiceer. Je kunt ook berichten, evenementen en groepen bewerken.
          </p>
          <form action={visitorLoginAction}>
            <button type="submit">Naar de studio</button>
          </form>
        </section>
        {DEMO_MEMBERS.map((m) => (
          <section key={m.name} className="demo-choice">
            <h2>Meedoen als {m.label}</h2>
            <p>
              {m.label} {m.about}. Meld je aan voor een evenement, word lid van een groep, of zet een kanttekening bij een zin in een
              bericht. Open {m.name === "sanne" ? "Joris" : "Sanne"} in een ander venster om te zien wat de ander ziet.
            </p>
            <form action={memberLoginAction}>
              <input type="hidden" name="member" value={m.name} />
              <button type="submit">Inloggen als {m.label}</button>
            </form>
          </section>
        ))}
      </div>
      <p className="cg-muted">
        Twee vensters met verschillende leden? Gebruik een privévenster voor de tweede: één browser onthoudt één inlog.
      </p>
    </article>
  );
}
