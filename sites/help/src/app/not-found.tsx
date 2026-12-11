import type { Metadata } from "next";
import Link from "next/link";
import { SearchBox, Shell } from "@/components/site-chrome";

export const metadata: Metadata = { title: "Niet gevonden" };

export default function NotFound() {
  return (
    <Shell>
      <section className="help-hero">
        <p className="eyebrow">Niet gevonden</p>
        <h1>Deze pagina bestaat niet (meer).</h1>
        <p>
          Misschien heeft het hoofdstuk een andere titel gekregen. Zoek het op, of begin bij <Link href="/">de start</Link>.
        </p>
        <SearchBox big />
      </section>
    </Shell>
  );
}
