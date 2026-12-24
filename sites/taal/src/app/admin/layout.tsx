import { AdminGate } from "@imprint/runtime-admin/admin-server";
import { Root, rootMetadata } from "@/components/root";
import { admin } from "@/lib/admin";
import { adminActions } from "@/lib/admin-actions";

// Sessions live in a cookie, so everything under /admin renders per request.
export const dynamic = "force-dynamic";

export const generateMetadata = rootMetadata;

/** The shared admin (@imprint/runtime-admin) with this site's context; see lib/admin.ts. A root layout of its own (components/root.tsx); the admin is in English. */
export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <Root lang="en">
      <AdminGate admin={admin} actions={adminActions} helpHref="https://help.imprint-engine.nl">
        {children}
      </AdminGate>
    </Root>
  );
}
