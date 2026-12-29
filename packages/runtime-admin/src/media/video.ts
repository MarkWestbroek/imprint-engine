import type { AssetVideo } from "@imprint/content-core";

/**
 * What the library reads from a video at upload: duration, size, codec and
 * whether there is sound. Only the container's own tables are read (MP4 boxes,
 * WebM elements); nothing is decoded or converted.
 */
export type VideoInfo = { width?: number; height?: number; video: AssetVideo };

const text = (b: Uint8Array, from: number, to: number) => Buffer.from(b.subarray(from, to)).toString("latin1");
const viewOf = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);
const seconds = (n: number) => (Number.isFinite(n) && n > 0 ? Math.round(n * 1000) / 1000 : undefined);

/** The brands of the image formats that share MP4's container (AVIF, HEIF). */
const IMAGE_BRANDS = new Set(["avif", "avis", "mif1", "msf1", "miaf", "heic", "heix", "heim", "heis", "hevc", "hevx"]);

/** An ISO media file (`ftyp`) that is not an image. */
export const looksLikeMp4 = (b: Uint8Array) => text(b, 4, 8) === "ftyp" && !IMAGE_BRANDS.has(text(b, 8, 12));

/** An EBML file that says it is WebM (a general Matroska file does not play in browsers). */
export const looksLikeWebm = (b: Uint8Array) =>
  b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3 && text(b, 0, 64).includes("webm");

type Box = { type: string; from: number; to: number };

/** The boxes directly inside [from, to). A box that runs past the end stops the walk. */
function boxes(b: Uint8Array, from: number, to: number): Box[] {
  const view = viewOf(b);
  const out: Box[] = [];
  let pos = from;
  while (pos + 8 <= to) {
    let size = view.getUint32(pos);
    let head = 8;
    if (size === 1 && pos + 16 <= to) {
      size = Number(view.getBigUint64(pos + 8));
      head = 16;
    } else if (size === 0) size = to - pos; // to the end of the file
    if (size < head || pos + size > to) break;
    out.push({ type: text(b, pos + 4, pos + 8), from: pos + head, to: pos + size });
    pos += size;
  }
  return out;
}

/** Null when the file has no readable index (`moov`): cut off, or not a whole file. */
export function readMp4(b: Uint8Array): VideoInfo | null {
  const view = viewOf(b);
  const inside = (box: Box | undefined, type: string) => (box ? boxes(b, box.from, box.to).filter((x) => x.type === type) : []);
  const moov = boxes(b, 0, b.byteLength).find((x) => x.type === "moov");
  if (!moov) return null;

  const info: VideoInfo = { video: { audio: false } };
  const mvhd = inside(moov, "mvhd")[0];
  if (mvhd && mvhd.to - mvhd.from >= 32) {
    const long = b[mvhd.from] === 1; // version 1: 64-bit times
    const scale = view.getUint32(mvhd.from + (long ? 20 : 12));
    const length = long ? Number(view.getBigUint64(mvhd.from + 24)) : view.getUint32(mvhd.from + 16);
    info.video.duration = seconds(length / scale);
  }
  for (const trak of inside(moov, "trak")) {
    const mdia = inside(trak, "mdia")[0];
    const hdlr = inside(mdia, "hdlr")[0];
    const handler = hdlr ? text(b, hdlr.from + 8, hdlr.from + 12) : "";
    if (handler === "soun") info.video.audio = true;
    if (handler !== "vide" || info.video.codec) continue;
    const stsd = inside(inside(inside(mdia, "minf")[0], "stbl")[0], "stsd")[0];
    if (stsd && stsd.to - stsd.from >= 16) info.video.codec = text(b, stsd.from + 12, stsd.from + 16);
    const tkhd = inside(trak, "tkhd")[0];
    if (tkhd && tkhd.to - tkhd.from >= 84) {
      // The size as shown, in 16.16 at the end of the box; before it the matrix, which says "turned" for a phone held upright.
      const w = Math.round(view.getUint32(tkhd.to - 8) / 65536);
      const h = Math.round(view.getUint32(tkhd.to - 4) / 65536);
      const turned = view.getInt32(tkhd.to - 44) === 0 && view.getInt32(tkhd.to - 40) !== 0;
      if (w && h) [info.width, info.height] = turned ? [h, w] : [w, h];
    }
  }
  return info;
}

/** The WebM elements that are read or stepped into. */
const EL = {
  segment: 0x18538067, info: 0x1549a966, scale: 0x2ad7b1, duration: 0x4489,
  tracks: 0x1654ae6b, entry: 0xae, type: 0x83, codec: 0x86, video: 0xe0, width: 0xb0, height: 0xba, cluster: 0x1f43b675,
};

/** The first picture's elements only; reading stops where the frames begin. */
export function readWebm(b: Uint8Array): VideoInfo | null {
  const view = viewOf(b);
  const info: VideoInfo = { video: { audio: false } };
  let scale = 1_000_000;
  let length: number | undefined;
  let found = false;

  /** A variable-length number: its first byte tells how long it is. An id keeps that marker, a size loses it. */
  const vint = (pos: number, keep: boolean): { value: number; next: number; unknown: boolean } | null => {
    const first = b[pos];
    if (!first) return null;
    const n = Math.clz32(first) - 23;
    if (n > 8 || pos + n > b.byteLength) return null;
    let value = keep ? first : first & (0xff >> n);
    let unknown = value === 0xff >> n;
    for (let i = 1; i < n; i++) {
      value = value * 256 + b[pos + i]!;
      unknown &&= b[pos + i] === 0xff;
    }
    return { value, next: pos + n, unknown };
  };
  const uint = (from: number, to: number) => {
    let n = 0;
    for (let i = from; i < to; i++) n = n * 256 + b[i]!;
    return n;
  };
  const walk = (from: number, to: number): boolean => {
    let pos = from;
    while (pos < to) {
      const id = vint(pos, true);
      const size = id && vint(id.next, false);
      if (!id || !size) return false;
      if (id.value === EL.cluster) return false;
      const start = size.next;
      const end = size.unknown ? to : Math.min(to, start + size.value);
      if (id.value === EL.segment || id.value === EL.info || id.value === EL.tracks || id.value === EL.entry || id.value === EL.video) {
        if (id.value === EL.tracks) found = true;
        if (!walk(start, end)) return false;
      } else if (id.value === EL.scale) scale = uint(start, end);
      else if (id.value === EL.duration) length = end - start === 4 ? view.getFloat32(start) : end - start === 8 ? view.getFloat64(start) : undefined;
      else if (id.value === EL.type) info.video.audio ||= uint(start, end) === 2;
      else if (id.value === EL.codec && text(b, start, start + 2) === "V_") info.video.codec = text(b, start + 2, end);
      else if (id.value === EL.width) info.width = uint(start, end) || undefined;
      else if (id.value === EL.height) info.height = uint(start, end) || undefined;
      pos = end;
    }
    return true;
  };
  walk(0, b.byteLength);
  if (length !== undefined) info.video.duration = seconds((length * scale) / 1e9);
  return found ? info : null;
}
