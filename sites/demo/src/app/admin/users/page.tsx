import { UsersScreen } from "@imprint/runtime-admin/admin-server";
import { admin } from "@/lib/admin";
import { adminActions } from "@/lib/admin-actions";
import { NotInDemo, visitorSignedIn } from "@/lib/demo-guard";

export default async function AdminUsers() {
  if (await visitorSignedIn()) return <NotInDemo />;
  return <UsersScreen admin={admin} actions={adminActions} />;
}
