import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { store } from "@/lib/content";
import { widgetContext } from "@/lib/widget-context";
import { DefaultView } from "@/components/default-view";
import {
  ProductComponents,
  ProductHeader,
  ProductReleases,
  ProductSpecs,
} from "@/components/product-sections";
import { resolveMediaAll } from "@imprint/runtime-admin";
import { Gallery } from "@imprint/widgets-standard/media";

/**
 * Product page. The sections live in components/product-sections.tsx, shared
 * with the subject-widgets — so a studio-built _view/product reproduces this
 * page exactly, and edits there replace this fallback.
 */

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const products = await store.listProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await store.getProduct(slug);
  if (!product) return {};
  return { title: product.name, description: product.tagline };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const ctx = await widgetContext();
  const product = await store.getProduct(slug, ctx.readOptions);
  if (!product) notFound();

  const fallback = (
    <article className="space-y-10">
      <ProductHeader product={product} ctx={ctx} />

      {product.media.length > 0 && (
        <section className="max-w-3xl">
          {/* W3: product photos/video — media[] rendered as a gallery. */}
          <Gallery
            images={(await resolveMediaAll(ctx, product.media)).flatMap((m) => (m ? [{ src: m.src, alt: m.alt || product.name }] : []))}
            columns={3}
          />
        </section>
      )}

      <ProductSpecs product={product} />
      <ProductComponents product={product} ctx={ctx} />
      <ProductReleases product={product} ctx={ctx} />
    </article>
  );

  return (
    <DefaultView type="product" subject={product} title={product.name} fallback={fallback} />
  );
}
