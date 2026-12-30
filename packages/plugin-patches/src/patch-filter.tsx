"use client";

import { useMemo, useState, type ReactNode } from "react";
import { groupByFolder, matches, tagAxes, tagCounts, tagLabel, type FilterItem } from "./filter";

/**
 * A list of patches with a search box, tag chips per axis and a heading per
 * folder. The cards come in rendered (`node`), so the public lists stay
 * prerendered and the moderator's cards keep their server-side demo; this
 * only decides which ones show. A tag that would leave nothing with the
 * current choice is greyed out (the whole list is here, so that is a count,
 * not a request). Without any folder in the list there are no headings; with
 * one item there is nothing to filter.
 */
export type PatchFilterLabels = {
  search: string;
  /** Heading of the patches without a folder. */
  other: string;
  /** Axis name of the tags without one. */
  tags: string;
  clear: string;
  none: string;
  /** "{n} of {total}". */
  shown: string;
};

export function PatchFilter({
  items,
  folders = [],
  labels,
  columns = false,
}: {
  items: (FilterItem & { node: ReactNode })[];
  /** The site's folders, in the order they are shown; others follow alphabetically. */
  folders?: string[];
  labels: PatchFilterLabels;
  /** Two cards next to each other (the public lists); one per row otherwise. */
  columns?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const axes = useMemo(() => tagAxes(items), [items]);
  const shown = items.filter((item) => matches(item, query, picked));
  const counts = useMemo(() => tagCounts(items, query, picked), [items, query, picked]);
  const groups = groupByFolder(shown, folders);
  const filed = items.some((item) => item.folder !== "");
  const filtering = query.trim() !== "" || picked.length > 0;
  const toggle = (tag: string) => setPicked((now) => (now.includes(tag) ? now.filter((t) => t !== tag) : [...now, tag]));
  const list = columns ? "grid gap-4 sm:grid-cols-2" : "space-y-6";

  return (
    <div>
      {items.length > 1 && (
        <div className="mb-6 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={labels.search}
              aria-label={labels.search}
              className="w-full max-w-sm rounded-md border border-line bg-background px-3 py-1.5 text-sm"
            />
            {filtering && (
              <>
                <span className="text-xs text-muted" aria-live="polite">
                  {labels.shown.replace("{n}", String(shown.length)).replace("{total}", String(items.length))}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setPicked([]);
                  }}
                  className="text-xs text-accent hover:underline"
                >
                  {labels.clear}
                </button>
              </>
            )}
          </div>
          {axes.map(({ axis, tags }) => (
            <div key={axis} className="flex flex-wrap items-baseline gap-1.5">
              <span className="w-20 shrink-0 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">{axis || labels.tags}</span>
              {tags.map((tag) => {
                const on = picked.includes(tag);
                // A dead end with the current choice; a picked tag stays clickable, to take it back.
                const dead = !on && (counts.get(tag) ?? 0) === 0;
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={on}
                    disabled={dead}
                    onClick={() => toggle(tag)}
                    className={`rounded-full border px-2 py-0.5 text-xs ${on ? "border-accent bg-accent text-background" : dead ? "cursor-not-allowed border-line text-muted opacity-40" : "border-line text-muted hover:text-foreground"}`}
                  >
                    {tagLabel(tag)}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}
      {shown.length === 0 ? (
        <p className="text-sm text-muted">{labels.none}</p>
      ) : (
        <div className="space-y-8">
          {groups.map(({ folder, items: group }) => (
            <section key={folder}>
              {filed && (
                <h2 className="eyebrow mb-3">
                  {folder || labels.other} <span className="text-muted">({group.length})</span>
                </h2>
              )}
              <ul className={list}>
                {group.map((item) => (
                  <li key={item.key}>{item.node}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
