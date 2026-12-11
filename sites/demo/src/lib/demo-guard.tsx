import Link from "next/link";
import { auth } from "@/lib/admin";
import { isVisitor, visitorMayEdit } from "@/lib/demo";

/**
 * The admin's guard on the demo (docs/design/editor-demo.md §4): a throwaway
 * editor changes content, not how the site is set up. The engine's admin asks
 * only "may this session edit"; the narrower rule lives here, in this site's
 * own routes and "use server" wrappers.
 */

export const NOT_IN_DEMO = "In de demo bewerk je inhoud, niet de inrichting van de site (menu, thema, instellingen, gebruikers, bestanden).";

/** Is the signed-in user a throwaway editor? */
export async function visitorSignedIn(): Promise<boolean> {
  return isVisitor((await auth.getSession())?.name);
}

/** May the signed-in user change this type? Everyone but a throwaway editor: yes. */
export async function mayEditType(type: unknown): Promise<boolean> {
  return !(await visitorSignedIn()) || (typeof type === "string" && visitorMayEdit(type));
}

/** The screen a throwaway editor gets instead of the menu, the theme, the users… */
export function NotInDemo() {
  return (
    <div className="mx-auto max-w-xl py-16">
      <h1 className="text-2xl font-semibold">Niet in de demo</h1>
      <p className="mt-3 text-muted">{NOT_IN_DEMO}</p>
      <p className="mt-6">
        <Link href="/admin/page" className="underline">
          Naar de pagina&apos;s
        </Link>
      </p>
    </div>
  );
}
