import type { Metadata } from "next";
import { messagesFor } from "@imprint/content-core";
import { fixedAlternates } from "@/lib/locale";
import { clientsTexts } from "@/texts/voor-opdrachtgevers";
import { ClientsView } from "@/views/voor-opdrachtgevers";

const LOCALE = "nl";

export const dynamic = "force-static";

export async function generateMetadata(): Promise<Metadata> {
  const t = messagesFor(clientsTexts, LOCALE);
  return { title: t.metaTitle, description: t.metaDescription, alternates: await fixedAlternates("voor-opdrachtgevers", LOCALE) };
}

export default function VoorOpdrachtgeversPage() {
  return <ClientsView locale={LOCALE} />;
}
