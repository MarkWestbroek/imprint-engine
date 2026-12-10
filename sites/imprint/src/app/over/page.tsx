import type { Metadata } from "next";
import { messagesFor } from "@imprint/content-core";
import { fixedAlternates } from "@/lib/locale";
import { aboutTexts } from "@/texts/over";
import { AboutView } from "@/views/over";

const LOCALE = "nl";

export async function generateMetadata(): Promise<Metadata> {
  const t = messagesFor(aboutTexts, LOCALE);
  return { title: t.metaTitle, description: t.metaDescription, alternates: await fixedAlternates("over", LOCALE) };
}

export default function OverPage() {
  return <AboutView locale={LOCALE} />;
}
