import type { Metadata } from "next";
import { messagesFor } from "@imprint/content-core";
import { fixedAlternates } from "@/lib/locale";
import { featuresTexts } from "@/texts/mogelijkheden";
import { FeaturesView } from "@/views/mogelijkheden";

const LOCALE = "en";

export async function generateMetadata(): Promise<Metadata> {
  const t = messagesFor(featuresTexts, LOCALE);
  return { title: t.metaTitle, alternates: await fixedAlternates("mogelijkheden", LOCALE) };
}

export default function EnglishFeaturesPage() {
  return <FeaturesView locale={LOCALE} />;
}
