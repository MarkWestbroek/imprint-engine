import type { Product } from "@imprint/content-core";
import { resolveMedia, type WidgetContext } from "@imprint/runtime-admin";

/**
 * A product's line icon (`product.icon`: a library asset, a public/ path or a
 * URL), for its cards and page header. Decorative — the name stands right
 * next to it — so the alt text is empty. Nothing without an icon.
 *
 * With an `iconLight` as well, both are rendered and the theme decides which
 * one shows (`.icon-for-dark` / `.icon-for-light` in globals.css, switched
 * per theme by ThemeStyles) — in CSS, so a static page needs no script and a
 * theme switch shows no flash.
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
  const [icon, light] = await Promise.all([resolveMedia(ctx, product.icon), resolveMedia(ctx, product.iconLight)]);
  if (!icon) return null;
  /* eslint-disable @next/next/no-img-element -- an SVG from the library or public/, no optimisation to gain */
  if (!light) return <img src={icon.src} alt="" width={96} height={60} className={className} />;
  return (
    <>
      <img src={icon.src} alt="" width={96} height={60} className={`icon-for-dark ${className}`} />
      <img src={light.src} alt="" width={96} height={60} className={`icon-for-light ${className}`} />
    </>
  );
  /* eslint-enable @next/next/no-img-element */
}
