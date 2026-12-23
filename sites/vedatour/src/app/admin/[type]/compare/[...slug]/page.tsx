import { CompareScreen } from "@imprint/runtime-admin/admin-server";
import { admin } from "@/lib/admin";

type Props = {
  params: Promise<{ type: string; slug: string[] }>;
  searchParams: Promise<{ lang?: string }>;
};

/** Two languages of one item side by side, to check a translation (design/meertaligheid.md layer 4). */
export default async function AdminCompare({ params, searchParams }: Props) {
  const { type, slug: slugParts } = await params;
  const { lang } = await searchParams;
  const slug = slugParts.map(decodeURIComponent).join("/");
  return <CompareScreen admin={admin} type={type} slug={slug} lang={lang} />;
}
