import assert from "node:assert/strict";
import { test } from "node:test";
import { groupByFolder, matches, tagAxes, tagCounts, tagLabel, type FilterItem } from "../src/filter";

/** Finding a patch in a list: folders arrange, tags and words search. */
const item = (key: string, folder: string, tags: string[], text = key): FilterItem => ({ key, folder, tags, text });
const items = [
  item("warm-pad", "VCO", ["klank/pad", "sfeer/rustig", "tijdperk/jaren-80"], "Warm pad met auto-wah ladder"),
  item("bel", "FM", ["klank/klokken", "sfeer/helder"], "Stuiterbel fm"),
  item("koor", "", ["klank/koor", "sfeer/rustig", "live"], "Studiokoor sampler"),
  item("lead", "Zelfbouw", ["klank/lead", "tijdperk/jaren-80"], "Vuurladder ladder"),
];

test("the tags of a list per axis, bare words last; a chip shows the word", () => {
  assert.deepEqual(tagAxes(items), [
    { axis: "klank", tags: ["klank/klokken", "klank/koor", "klank/lead", "klank/pad"] },
    { axis: "sfeer", tags: ["sfeer/helder", "sfeer/rustig"] },
    { axis: "tijdperk", tags: ["tijdperk/jaren-80"] },
    { axis: "", tags: ["live"] },
  ]);
  assert.deepEqual([tagLabel("klank/pad"), tagLabel("live")], ["pad", "live"]);
});

test("or within an axis, and between axes", () => {
  const keys = (query: string, picked: string[]) => items.filter((i) => matches(i, query, picked)).map((i) => i.key);
  assert.deepEqual(keys("", []), ["warm-pad", "bel", "koor", "lead"]);
  assert.deepEqual(keys("", ["klank/pad", "klank/lead"]), ["warm-pad", "lead"]);
  assert.deepEqual(keys("", ["sfeer/rustig", "tijdperk/jaren-80"]), ["warm-pad"]);
  assert.deepEqual(keys("", ["klank/pad", "klank/koor", "sfeer/rustig"]), ["warm-pad", "koor"]);
});

test("a tag that would leave nothing with the current choice counts 0; its own axis stays open", () => {
  // Picked: sfeer/helder (only "bel" has it). The eighties are a dead end, another mood is not.
  const counts = tagCounts(items, "", ["sfeer/helder"]);
  assert.equal(counts.get("tijdperk/jaren-80"), 0);
  assert.equal(counts.get("klank/klokken"), 1);
  assert.equal(counts.get("klank/pad"), 0);
  assert.equal(counts.get("sfeer/rustig"), 2); // "or" within the axis: it would add two
  assert.equal(counts.get("sfeer/helder"), 1);
  // The query narrows it as well; without any choice every tag counts its own items.
  assert.equal(tagCounts(items, "ladder", []).get("klank/klokken"), 0);
  assert.deepEqual([...tagCounts(items, "", []).values()].every((n) => n > 0), true);
});

test("every word of the query must occur, whatever its case", () => {
  const keys = (query: string) => items.filter((i) => matches(i, query, [])).map((i) => i.key);
  assert.deepEqual(keys("LADDER"), ["warm-pad", "lead"]);
  assert.deepEqual(keys("  ladder   pad "), ["warm-pad"]);
  assert.deepEqual(keys("orgel"), []);
  assert.deepEqual(items.filter((i) => matches(i, "sampler", ["sfeer/rustig"])).map((i) => i.key), ["koor"]);
});

test("folders in the site's order, then the others alphabetically, unfiled last; no empty folders", () => {
  const groups = groupByFolder(items, ["Klassiekers", "FM", "VCO"]);
  assert.deepEqual(groups.map((g) => [g.folder, g.items.map((i) => i.key)]), [["FM", ["bel"]], ["VCO", ["warm-pad"]], ["Zelfbouw", ["lead"]], ["", ["koor"]]]);
  assert.deepEqual(groupByFolder(items).map((g) => g.folder), ["FM", "VCO", "Zelfbouw", ""]);
});
