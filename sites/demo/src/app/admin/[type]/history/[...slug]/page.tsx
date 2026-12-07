import { HistoryScreen } from "@imprint/runtime-admin/admin-server";
import { admin } from "@/lib/admin";
import { adminActions } from "@/lib/admin-actions";
import { mayEditType, NotInDemo } from "@/lib/demo-guard";

type Props = {
  params: Promise<{ type: string; slug: string[] }>;
  searchParams: Promise<{ lang?: string }>;
};

export default async function AdminHistory({ params, searchParams }: Props) {
  const { type, slug: slugParts } = await params;
  const { lang } = await searchParams;
  const slug = slugParts.map(decodeURIComponent).join("/");
  if (!(await mayEditType(type))) return <NotInDemo />;
  return <HistoryScreen admin={admin} type={type} slug={slug} lang={lang} actions={adminActions} />;
}
