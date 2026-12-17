import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/admin";

/**
 * The dienstenmodule (Fundament docs/ai-modelvoorstel-uit-pdc.md): choose a PDC-item, look at a
 * modelvoorstel. Behind the login like the register: the Studio projects are private, and this
 * site must not show them with its own account to anyone.
 */
export default async function DienstenLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (!(await auth.getSession())) redirect("/admin");
  return (
    <div className="space-y-6">
      <nav aria-label="Diensten" className="flex gap-4 text-sm">
        <Link href="/diensten" className="text-accent underline-offset-2 hover:underline">
          Product of dienst kiezen
        </Link>
        <Link href="/diensten/voorstel" className="text-accent underline-offset-2 hover:underline">
          Voorstel bekijken
        </Link>
      </nav>
      {children}
    </div>
  );
}
