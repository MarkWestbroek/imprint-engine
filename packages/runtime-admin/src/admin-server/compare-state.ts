import type { ContentRecord, PageLayout, Translation } from "@imprint/content-core";
import { layoutRows } from "../layout";

/**
 * The pure half of the side-by-side view (compare.tsx): which version of the
 * source a translation follows, and what changed in the source since then.
 * No React, no store.
 */

/** The version of the source a translation follows: the one saved at that moment, else the last one before it. */
export function followedVersion(versions: ContentRecord[], follows: Translation | null): ContentRecord | null {
  if (!follows) return null;
  const at = new Date(follows.source.version).getTime();
  return (
    versions.find((v) => v.txFrom.getTime() === at) ??
    [...versions].sort((a, b) => b.txFrom.getTime() - a.txFrom.getTime()).find((v) => v.txFrom.getTime() <= at) ??
    null
  );
}

type PageData = { title?: unknown; body?: unknown; layout?: PageLayout } & Record<string, unknown>;

/** The rows of a page's data, in the renderer's shape (old template formats included). */
export const rowsOf = (data: unknown) => {
  const layout = (data as PageData | null)?.layout;
  return layout ? layoutRows(layout) : [];
};

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * What changed in a page's source since the version a translation follows:
 * the title, the body, and per row of the current source whether it differs
 * from the row at the same place then. Null without a followed version
 * (nothing to compare with).
 */
export function pageChanges(then: unknown, now: unknown): { title: boolean; body: boolean; rows: boolean[] } | null {
  if (!then || !now) return null;
  const a = then as PageData;
  const b = now as PageData;
  const before = rowsOf(a);
  return {
    title: !same(a.title, b.title),
    body: !same(a.body, b.body),
    rows: rowsOf(b).map((row, r) => !same(row, before[r])),
  };
}

/** What changed in any other item's source since then: the top-level fields that differ. */
export function fieldChanges(then: unknown, now: unknown): Set<string> | null {
  if (!then || !now) return null;
  const a = then as Record<string, unknown>;
  const b = now as Record<string, unknown>;
  return new Set([...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => !same(a[k], b[k])));
}
