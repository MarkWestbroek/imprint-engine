import { promises as fs } from "node:fs";
import path from "node:path";
import { AssetRecordSchema, assetRefSlug } from "@imprint/content-core";
import type { WidgetContext } from "../page-renderer";
import { fileAccess } from "./access";

/** Why a file could not be read, in words for the editor. */
export class MediaReadError extends Error {}

const MAX_BYTES = 4 * 1024 * 1024;

/** The file at its public address on the site's own `baseUrl`. The address holds a content hash, so any copy is the right one. */
async function fromRunningSite(ctx: WidgetContext, slug: string, original: string): Promise<string> {
  const missing = (why: string) => new MediaReadError(`The file of "${slug}" is missing: not on disk, and ${why}`);
  let res: Response;
  let host = "the site";
  try {
    const url = new URL(original, (await ctx.store.getSiteConfig()).baseUrl);
    host = url.host;
    res = await fetch(url, { cache: "force-cache", redirect: "error", signal: AbortSignal.timeout(10_000) });
    if (res.ok) return await res.text();
  } catch (err) {
    throw missing(`${host} did not answer (${err instanceof Error ? err.message : String(err)})`);
  }
  throw missing(`${host} answered ${res.status}`);
}

/**
 * The text of a data file a widget draws from (a score, a data set), for a
 * viewer on the server. `resolveMedia` gives the address of a file; this gives
 * what is in it. Three forms, as in every asset field, minus one:
 *
 * - `asset:<slug>`: a library file, and only one that is public. What a viewer
 *   draws ends up in prerendered HTML, so a restricted file is refused, also
 *   for an editor who may open it;
 * - `/path`: a file in the site's own public/;
 * - `data:`: the content itself (the widget catalogue's examples).
 *
 * An http(s) address is refused on purpose: the server never fetches what an
 * editor typed (SSRF; on the demo every visitor is an editor).
 *
 * One fetch there is: an image build has the database but not the volume with
 * the files (docs/deploy-vps.md), and pages are prerendered there. A library
 * file that is not on disk is then asked from the running site itself, at the
 * address any visitor uses; the record says which, nobody types it.
 */
export async function readMediaText(ctx: WidgetContext, value: string, opts: { maxBytes?: number; publicDir?: string } = {}): Promise<string> {
  const max = opts.maxBytes ?? MAX_BYTES;
  const tooLarge = () => new MediaReadError(`The file is larger than ${Math.round(max / 1024 / 1024)} MB`);

  if (value.startsWith("data:")) {
    const m = /^data:[^,]*?(;base64)?,([\s\S]*)$/.exec(value);
    if (!m) throw new MediaReadError("Not a valid data: address");
    if (value.length > max * 2) throw tooLarge();
    try {
      return m[1] ? Buffer.from(m[2]!, "base64").toString("utf8") : decodeURIComponent(m[2]!);
    } catch {
      throw new MediaReadError("Not a valid data: address");
    }
  }

  const slug = assetRefSlug(value);
  if (slug) {
    const record = ctx.writableStore ? await ctx.writableStore.getItem("asset", slug) : null;
    const parsed = record ? AssetRecordSchema.safeParse(record.data) : null;
    if (!parsed?.success) throw new MediaReadError(`There is no file "${slug}" in the media library`);
    const { original, size } = parsed.data.file;
    if (fileAccess(parsed.data, original) !== "public") throw new MediaReadError(`The file "${slug}" is not public`);
    if (size > max) throw tooLarge();
    const base = `${ctx.assets?.urlBase.replace(/\/$/, "")}/`;
    if (!ctx.assets || !original.startsWith(base)) throw new MediaReadError("This site does not let widgets read files (WidgetContext.assets)");
    const stream = await ctx.assets.read(original.slice(base.length));
    return stream ? new Response(stream).text() : fromRunningSite(ctx, slug, original);
  }

  if (!value.startsWith("/") || value.startsWith("//")) throw new MediaReadError("Choose a file from the media library, or a path in public/");
  const root = path.resolve(/* turbopackIgnore: true */ opts.publicDir ?? path.join(process.cwd(), "public"));
  let file: string;
  try {
    file = path.resolve(/* turbopackIgnore: true */ root, `.${decodeURIComponent(value.split(/[?#]/)[0]!)}`);
  } catch {
    throw new MediaReadError("Not a valid path");
  }
  if (!file.startsWith(root + path.sep)) throw new MediaReadError("Not a path in public/");
  const stat = await fs.stat(file).catch(() => null);
  if (!stat?.isFile()) throw new MediaReadError(`There is no file ${value} in public/`);
  if (stat.size > max) throw tooLarge();
  return fs.readFile(file, "utf8");
}
