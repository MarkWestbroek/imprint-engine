import { leesConfigFromEnv, StudioLezer, VoorstelFout } from "@imprint/plugin-omnium/voorstel";
import { auth } from "@/lib/admin";

/**
 * One diagram of a Studio project as an image, for the page "Voorstel bekijken": drawn from the
 * replayed model (current), from the snapshot when that fails. The site reads with its own read
 * account (the token stays on the server) and serves the SVG as an image with a sandbox policy:
 * an <img> runs no scripts, and opened on its own it runs none either.
 */
export async function GET(req: Request): Promise<Response> {
  if (!(await auth.getSession())) return new Response("Niet ingelogd.", { status: 401 });
  const q = new URL(req.url).searchParams;
  const [project, profiel, diagram] = [q.get("project"), q.get("profiel"), q.get("diagram")];
  if (!project || !profiel || !diagram) return new Response("project, profiel en diagram zijn nodig.", { status: 400 });
  const cfg = leesConfigFromEnv();
  if (!cfg) return new Response("Deze site heeft geen account voor de Studio.", { status: 503 });
  try {
    const { svg, bron, achterstand } = await new StudioLezer(cfg).diagramActueel(project, profiel, diagram);
    return new Response(svg, {
      headers: {
        "content-type": "image/svg+xml; charset=utf-8",
        "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; sandbox",
        "x-content-type-options": "nosniff",
        "cache-control": "private, no-store",
        "x-omnium-bron": bron,
        "x-omnium-achterstand": String(achterstand),
      },
    });
  } catch (e) {
    const status = e instanceof VoorstelFout && e.status ? e.status : 502;
    return new Response(e instanceof Error ? e.message : "Het diagram is niet op te halen.", { status });
  }
}
