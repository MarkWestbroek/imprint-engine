import { ItemEditScreen, PageStudioScreen } from "@imprint/runtime-admin/admin-server";
import { admin } from "@/lib/admin";
import { adminActions } from "@/lib/admin-actions";
import { mayEditType, NotInDemo } from "@/lib/demo-guard";

type Props = {
  params: Promise<{ type: string; slug?: string[] }>;
  searchParams: Promise<{ lang?: string; previewAs?: string; beside?: string }>;
};

/** Pages get the visual studio (the shared one, with this site's widgets and chrome); the rest the generic form. */
export default async function AdminEdit({ params, searchParams }: Props) {
  const { type, slug: slugParts } = await params;
  const { lang, previewAs, beside } = await searchParams;
  const slug = slugParts?.map(decodeURIComponent).join("/");
  if (!(await mayEditType(type))) return <NotInDemo />;
  if (type === "page") {
    return <PageStudioScreen admin={admin} actions={adminActions} slug={slug} lang={lang} previewAs={previewAs} beside={beside} />;
  }
  return <ItemEditScreen admin={admin} type={type} slug={slug} lang={lang} actions={adminActions} />;
}
