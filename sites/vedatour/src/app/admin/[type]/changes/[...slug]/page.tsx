import { notFound } from "next/navigation";
import { TranslationChangesScreen } from "@imprint/runtime-admin/admin-server";
import { admin } from "@/lib/admin";
import { adminActions } from "@/lib/admin-actions";

type Props = { params: Promise<{ type: string; slug: string[] }> };

/** "Translate my changes": the proposals for a page's translations, to review (design/meertaligheid.md). */
export default async function AdminTranslationChanges({ params }: Props) {
  const { type, slug: slugParts } = await params;
  if (type !== "page") notFound();
  const slug = slugParts.map(decodeURIComponent).join("/");
  return <TranslationChangesScreen admin={admin} slug={slug} actions={adminActions} />;
}
