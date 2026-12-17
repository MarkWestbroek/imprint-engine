import type { Metadata } from "next";
import { PdcKiezen } from "@imprint/plugin-omnium/diensten";

/**
 * Choose a PDC-item: a product of the UPL, with its legal grounds as the UPL gives them, and
 * optionally the description a gemeente publishes in the Samenwerkende Catalogi. The choice is
 * the address (?upl=<URI>&gemeente=…); nothing is stored yet.
 */

export const metadata: Metadata = { title: "Product of dienst kiezen" };

type Props = { searchParams: Promise<{ zoek?: string; lagen?: string; upl?: string; gemeente?: string }> };

export default async function DienstKiezen({ searchParams }: Props) {
  const q = await searchParams;
  return <PdcKiezen basis="/diensten" voorstelHref="/diensten/voorstel" zoek={q.zoek} alleLagen={q.lagen === "0"} upl={q.upl} gemeente={q.gemeente} />;
}
