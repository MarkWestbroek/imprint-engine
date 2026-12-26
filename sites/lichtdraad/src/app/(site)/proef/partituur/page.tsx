import { notFound } from "next/navigation";
import { Widget } from "@imprint/runtime-admin";
import { widgetContext } from "@/lib/widget-context";
import { widgetComponents } from "@/widgets/components";
import { widgetRegistry } from "@/widgets/registry";

export const metadata = { title: "Proef: partituur", robots: { index: false } };

const SCORE = "/media/proef/partituur.json";
const FILM = "/media/proef/film.mp4";
const examples = [
  { score: SCORE, video: FILM, title: "1. Film met partituur (kies zelf de stand)" },
  { score: SCORE, video: FILM, title: "2. Film, begint met de partituur in de hoek", place: "corner", showVoices: false },
  { score: SCORE, audio: "/media/proef/muziek.wav", title: "3. Alleen geluid", showVoices: false },
];

/**
 * A local test page for the score widget, with a made-up piece
 * (scripts/proef-partituur.mjs). Only in development: 404 on the live site.
 */
export default async function ProefPartituur() {
  if (process.env.NODE_ENV === "production") notFound();
  const ctx = await widgetContext();
  return (
    <>
      <h1>Proef: partituur</h1>
      <div className="space-y-8">
        {examples.map((config) => (
          <Widget key={config.title} widget={widgetRegistry.parse({ type: "score", config })} viewers={widgetComponents} ctx={ctx} />
        ))}
      </div>
    </>
  );
}
