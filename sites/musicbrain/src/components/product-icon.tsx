import type { Product } from "@imprint/content-core";
import { resolveMedia, type WidgetContext } from "@imprint/runtime-admin";

/**
 * A product's line icon (`product.icon`: a library asset, a public/ path or a
 * URL), for its cards and page header. Decorative — the name stands right
 * next to it — so the alt text is empty. Nothing without an icon.
 */
export async function ProductIcon({
  product,
  ctx,
  className = "h-auto w-14",
}: {
  product: Product;
  ctx: WidgetContext;
  className?: string;
}) {
  const icon = await resolveMedia(ctx, product.icon);
  if (!icon) return null;
  // eslint-disable-next-line @next/next/no-img-element -- an SVG from the library or public/, no optimisation to gain
  return <img src={icon.src} alt="" width={96} height={60} className={className} />;
}
