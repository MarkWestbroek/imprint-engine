/**
 * Makes the material for the local test page /proef/partituur: a made-up piece
 * for nine voices as a score, a recording (wav) and a film with a dark, a light
 * and a busy scene. Everything lands in public/media/proef/, outside git.
 * Needs ffmpeg. Run: node scripts/proef-partituur.mjs
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const out = path.resolve(import.meta.dirname, "../public/media/proef");
mkdirSync(out, { recursive: true });
const DURATION = 42;
const chords = [[45, 52, 57, 60, 64], [41, 48, 57, 60, 65], [43, 50, 59, 62, 67], [40, 47, 55, 59, 64]];
const chordAt = (t) => chords[Math.floor(t / 3) % chords.length];
const every = (from, to, step, f) => Array.from({ length: Math.round((to - from) / step) }, (_, i) => f(+(from + i * step).toFixed(3), i)).filter(Boolean);
const swell = (t) => Math.round(45 + 70 * Math.sin((Math.PI * t) / DURATION));

const voices = [
  { name: { nl: "Fluit", en: "Flute" }, patch: "proef-fluit", notes: every(2, 40, 0.5, (t, i) => i % 7 < 5 && [t, 0.42, chordAt(t)[2 + (i % 3)] + 12, swell(t)]) },
  { name: { nl: "Hobo", en: "Oboe" }, patch: "proef-hobo", set: ["filter.cutoff=0.4"], notes: every(15, 27, 1, (t, i) => i % 4 !== 3 && [t, 0.9, chordAt(t)[1 + (i % 4)] + 12, 80]) },
  { name: { nl: "Klok", en: "Bell" }, patch: "proef-klok", notes: every(0, 42, 6, (t) => [t, 2.5, chordAt(t)[4] + 24, 100]) },
  { name: { nl: "Koor", en: "Choir" }, patch: "proef-koor", notes: every(27, 42, 3, (t) => t).flatMap((t) => chordAt(t).slice(2).map((n) => [t, 2.9, n, swell(t)])) },
  { name: { nl: "Hoge strijkers", en: "High strings" }, patch: "proef-strijkers", notes: every(12, 42, 3, (t) => t).flatMap((t) => chordAt(t).slice(3).map((n) => [t, 2.9, n + 12, swell(t) - 10])) },
  { name: { nl: "Lage strijkers", en: "Low strings" }, patch: "proef-strijkers", notes: every(6, 42, 3, (t) => t).flatMap((t) => chordAt(t).slice(0, 2).map((n) => [t, 2.9, n, swell(t) - 10])) },
  { name: { nl: "Harp", en: "Harp" }, patch: "proef-harp", notes: every(0, 27, 0.25, (t, i) => [t, 0.3, chordAt(t)[i % 5] + (i % 10 > 4 ? 12 : 0), 50 + (i % 5) * 9]) },
  { name: { nl: "Bas", en: "Bass" }, patch: "proef-bas", notes: every(14, 42, 1.5, (t) => [t, 1.2, chordAt(t)[0] - 12, 105]) },
  { name: { nl: "Trom", en: "Drum" }, notes: every(27, 41, 0.5, (t, i) => [t, 0.12, 36, i % 4 ? 55 : 125]) },
].map((v, i) => ({ ...v, ...(v.patch ? { midi: `/media/proef/stem-${i + 1}.mid` } : {}) }));

const score = {
  type: "imprint-score",
  version: 1,
  duration: DURATION,
  sections: [
    { t: 0, name: { nl: "Donker", en: "Dark" }, song: "/media/proef/deel-1.mmbsong.zip" },
    { t: 14, name: { nl: "Licht", en: "Light" }, song: "/media/proef/deel-2.mmbsong.zip" },
    { t: 27, name: { nl: "Druk", en: "Busy" } },
  ],
  accent: { t: 33, name: { nl: "hoogtepunt", en: "climax" } },
  voices,
};
writeFileSync(path.join(out, "partituur.json"), JSON.stringify(score));

// The recording: a plain sine per note, so ear and drawing can be compared.
const RATE = 22050;
const mix = new Float32Array(RATE * DURATION);
for (const { notes } of voices) {
  for (const [t, d, n, v] of notes) {
    const w = (2 * Math.PI * 440 * 2 ** ((n - 69) / 12)) / RATE;
    const len = Math.floor(d * RATE);
    const start = Math.floor(t * RATE);
    for (let i = 0; i < len && start + i < mix.length; i++) {
      mix[start + i] += Math.sin(w * i) * (v / 127) * 0.09 * Math.min(1, i / 400) * (1 - i / len);
    }
  }
}
const wav = Buffer.alloc(44 + mix.length * 2);
wav.write("RIFF", 0); wav.writeUInt32LE(36 + mix.length * 2, 4); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 2, 28);
wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(mix.length * 2, 40);
mix.forEach((s, i) => wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), 44 + i * 2));
writeFileSync(path.join(out, "muziek.wav"), wav);

const scene = (source) => ["-f", "lavfi", "-i", source];
execFileSync("ffmpeg", ["-y", "-loglevel", "error",
  ...scene("gradients=s=960x540:r=25:d=14:c0=0x05070d:c1=0x24406b:speed=0.02"),
  ...scene("gradients=s=960x540:r=25:d=13:c0=0xfff6dd:c1=0x9fd3ee:speed=0.02"),
  ...scene("testsrc2=s=960x540:r=25:d=15"),
  "-i", path.join(out, "muziek.wav"),
  "-filter_complex", "[0:v][1:v][2:v]concat=n=3:v=1[v]", "-map", "[v]", "-map", "3:a",
  "-c:v", "libx264", "-preset", "veryfast", "-g", "25", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart",
  path.join(out, "film.mp4")]);
console.log(`Klaar: ${out} (${voices.reduce((a, v) => a + v.notes.length, 0)} noten)`);
