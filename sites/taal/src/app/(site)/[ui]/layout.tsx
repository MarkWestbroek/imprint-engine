import { rootMetadata, SiteShell } from "@/components/root";
import { STANDAARD_UI } from "@/lib/ingang";
import { TAAL } from "../../../../imprint.config";

export const generateMetadata = rootMetadata;

/** Root layout of the pages without a package in their address (account, contact): `<html lang>` is the `ui` of the address. */
export default async function UiLayout({ children, params }: { children: React.ReactNode; params: Promise<{ ui: string }> }) {
  const { ui } = await params;
  return <SiteShell lang={() => (TAAL.ui.includes(ui) ? ui : STANDAARD_UI)}>{children}</SiteShell>;
}
