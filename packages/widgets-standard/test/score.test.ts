import assert from "node:assert/strict";
import { test } from "node:test";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { WidgetContext } from "@imprint/runtime-admin";

import { ScoreConfig } from "../src/schemas";
import { parseScore, partLink, scoreName, songLink, soundLink } from "../src/score";
import { notePaths, tickStep, timeX, X0, X1 } from "../src/score-geometry";
import { standardViewers } from "../src/viewers";

const piece = {
  type: "imprint-score",
  version: 1,
  duration: 20,
  sections: [
    { t: 10, name: "Two" },
    { t: 0, name: { nl: "Een", en: "One" }, song: "/media/one.mmbsong.zip" },
  ],
  voices: [
    { name: { nl: "Fluit", en: "Flute" }, patch: "test-flute", set: ["osc.pitch=2"], midi: "/media/flute.mid", notes: [[0, 1, 60, 127], [10, 2, 72, 10]] },
    { name: "Drum", notes: [[5, 0.1, 36, 100]] },
  ],
};
const asData = (doc: unknown) => `data:application/json,${encodeURIComponent(JSON.stringify(doc))}`;
const ctx = (over: Partial<WidgetContext> = {}) =>
  ({ locale: "nl", readOptions: {}, writableStore: null, store: { getSiteConfig: async () => ({ baseUrl: "https://site.example" }) }, ...over }) as unknown as WidgetContext;
const html = async (config: unknown, c = ctx()) =>
  renderToStaticMarkup((await (standardViewers.score as (p: { config: unknown; ctx: WidgetContext }) => Promise<ReactElement>)({ config: ScoreConfig.parse(config), ctx: c })) as ReactElement);

test("a score is checked, its sections sorted, and an error says where it is", () => {
  const score = parseScore(JSON.stringify(piece));
  assert.deepEqual(score.sections.map((s) => s.t), [0, 10]);
  assert.throws(() => parseScore("{"), /not valid JSON/);
  assert.throws(() => parseScore(JSON.stringify({ ...piece, voices: [{ name: "X", notes: [[0, 1, 200, 5]] }] })), /voices\.0\.notes\.0\.2/);
  assert.throws(() => parseScore(JSON.stringify({ ...piece, sections: [{ t: 0, name: "X", song: "javascript:alert(1)" }] })), /sections\.0\.song/);
});

test("a name comes in the reader's language, else English, else what there is", () => {
  assert.equal(scoreName({ nl: "Fluit", en: "Flute" }, "nl"), "Fluit");
  assert.equal(scoreName({ nl: "Fluit", en: "Flute" }, "pl"), "Flute");
  assert.equal(scoreName({ nl: "Fluit" }, "pl"), "Fluit");
});

test("links to the editor carry the sound, its knobs, the part and the language", () => {
  const base = "https://editor.example/";
  const voice = { patch: "test-flute", set: ["osc.pitch=2", "vca.gain=1"] };
  const sound = new URL(soundLink(base, voice, "nl")!).searchParams;
  assert.deepEqual([sound.get("patch"), sound.get("mode"), sound.getAll("set"), sound.get("lang")], ["test-flute", "play", ["osc.pitch=2", "vca.gain=1"], null]);
  const midi = "https://site.example/a b.mid?x=1&y=2";
  const part = new URL(partLink(base, voice, midi, "en")!).searchParams;
  assert.deepEqual([part.get("midi"), part.get("mode"), part.get("lang")], [midi, null, "en"]);
  assert.equal(partLink(base, voice, undefined), undefined);
  assert.equal(soundLink(base, { set: [] }), undefined);
  assert.equal(songLink(base, undefined), undefined);
});

test("notes are placed in time and height, and louder ones in a later path", () => {
  const paths = notePaths([[0, 10, 60, 127], [10, 10, 72, 1], [25, 1, 60, 60]], 20);
  assert.match(paths[3]!, new RegExp(`^M${X0} [\\d.]+h`));
  assert.match(paths[0]!, new RegExp(`^M${timeX(10, 20)} `));
  const y = (p: string) => Number(p.match(/^M[\d.]+ ([\d.]+)/)![1]);
  assert.ok(y(paths[3]!) > y(paths[0]!), "the higher note is drawn higher");
  assert.equal(paths[1]! + paths[2]!, "", "a note after the end is left out");
  assert.equal(timeX(20, 20), X1);
  for (const d of [3, 42, 95, 600, 7200, 20000]) assert.ok(d / tickStep(d) <= 14, `${d} s`);
});

test("the widget draws the score with its links; full addresses for what the editor fetches", async () => {
  const out = await html({ score: asData(piece), audio: "/media/a.mp3" });
  assert.match(out, /<audio/);
  assert.match(out, /role="slider"[^>]*aria-label="Tijdsbalk"/);
  assert.match(out, /midi=https%3A%2F%2Fsite\.example%2Fmedia%2Fflute\.mid/);
  assert.match(out, /song=https%3A%2F%2Fsite\.example%2Fmedia%2Fone\.mmbsong\.zip/);
  assert.match(out, />Fluit</);
  assert.equal(out.match(/met partij/g)?.length, 1);
});

test("with a film the three places are offered; the chosen one is drawn", async () => {
  const film = { score: asData(piece), video: "/media/f.mp4" };
  assert.match(await html(film), /aria-pressed="true"[^>]*>Onder de film/);
  assert.match(await html({ ...film, place: "corner" }), /data-score-mini/);
  assert.match(await html({ ...film, place: "over" }), /data-score-over/);
  const alone = await html({ ...film, place: "none" });
  assert.match(alone, /aria-pressed="true"[^>]*>Alleen film/);
  assert.doesNotMatch(alone, /data-score-bar/);
  assert.throws(() => ScoreConfig.parse({ ...film, video: "https://www.youtube.com/watch?v=abcdefg" }), /cannot follow/);
});

test("an address that is no address is refused before it can break the page", () => {
  for (const bad of ["http://a:b", "http://[", "http://%", "ftp://x.example/", "javascript:alert(1)", "editor"]) {
    assert.throws(() => ScoreConfig.parse({ score: "asset:x", editorUrl: bad }), /http\(s\) address/, bad);
  }
  assert.equal(ScoreConfig.parse({ score: "asset:x", editorUrl: "http://localhost:5173" }).editorUrl, "http://localhost:5173");
  const withSong = (song: string) => JSON.stringify({ ...piece, sections: [{ t: 0, name: "X", song }] });
  for (const bad of ["http://a:b/x.zip", "https://[", "//example.org/x.zip", "/\\[/x.zip"]) assert.throws(() => parseScore(withSong(bad)), /sections\.0\.song/, bad);
  for (const good of ["asset:one", "/media/a b.zip", "https://example.org/x.zip"]) assert.equal(parseScore(withSong(good)).sections[0]!.song, good);
});

test("a broken score leaves the player, and tells only the editor why", async () => {
  const broken = { score: asData({ type: "other" }), audio: "/media/a.mp3" };
  const visitor = await html(broken);
  assert.match(visitor, /<audio/);
  assert.doesNotMatch(visitor, /Score:/);
  assert.match(await html(broken, ctx({ readOptions: { includeDrafts: true } })), /Score: /);
});
