import type { Metadata } from "next";
import { fixedAlternates } from "@/lib/locale";
import { HomeView } from "@/views/home";

const LOCALE = "nl";

export async function generateMetadata(): Promise<Metadata> {
  return { alternates: await fixedAlternates("home", LOCALE) };
}

export default function Home() {
  return <HomeView locale={LOCALE} />;
}
