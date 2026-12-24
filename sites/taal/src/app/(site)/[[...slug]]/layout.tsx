import { rootMetadata, SiteShell } from "@/components/root";
import { ingangVoor } from "@/lib/ingang";
import { TAAL } from "../../../../imprint.config";

export const generateMetadata = rootMetadata;

/**
 * Root layout of the front pages, the lessons and the pages of the store.
 * `<html lang>` is the reader's language at this address (lib/ingang.ts):
 * `pl` at `/`, `en` at `/en/…`, `nl` at `/hindi` and `/nl/…`.
 */
export default async function SiteLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug?: string[] }> }) {
  const path = `/${((await params).slug ?? []).map(decodeURIComponent).join("/")}`;
  return <SiteShell lang={(nav) => ingangVoor(path, TAAL.ui, nav).lezer}>{children}</SiteShell>;
}
