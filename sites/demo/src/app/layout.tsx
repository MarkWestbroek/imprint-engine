import type { Metadata } from "next";
import { Source_Sans_3 } from "next/font/google";
import { ThemeInit, ThemeStyles } from "@/components/theme";
import { store } from "@/lib/content";
import "./globals.css";

const sans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-sans",
});

export async function generateMetadata(): Promise<Metadata> {
  const site = await store.getSiteConfig();
  return {
    metadataBase: new URL(site.baseUrl),
    title: { default: site.name, template: `%s — ${site.name}` },
    description: site.tagline,
    // A playground that is wiped every night: stay out of the search engines.
    robots: { index: false, follow: false },
  };
}

// Every page per request: the nightly reset (deploy.sh reset demo) empties the database, and a
// prerendered page would show yesterday's playground until the next build.
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const themes = await store.listThemes();
  return (
    // ThemeInit sets data-theme on <html> before hydration (no flash); React
    // did not render that attribute, hence suppressHydrationWarning.
    <html lang="nl" suppressHydrationWarning>
      <body className={sans.variable}>
        <ThemeInit />
        <ThemeStyles themes={themes} />
        {children}
      </body>
    </html>
  );
}
