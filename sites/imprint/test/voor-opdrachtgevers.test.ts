import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { standardWidgets } from "@imprint/widgets-standard/schemas";

/**
 * /voor-opdrachtgevers.md tells other people's AI assistants what Imprint can
 * do. A standard widget that is not in it would never be offered: add it
 * there (with one line on what it is) when you add a widget.
 */
/** The plugin catalogue (content/pages/plugins.json): each plugin there is one module bullet here. */
const pluginNames: string[] = [];
JSON.parse(readFileSync(path.resolve(import.meta.dirname, "../content/pages/plugins.json"), "utf8"), (key, value) => {
  if (value && typeof value === "object" && typeof value.name === "string" && typeof value.tagline === "string") pluginNames.push(value.name);
  return value;
});
const LANGS = ["", ".en", ".pl"]; // nl, en, pl: keep them in step

for (const lang of LANGS) {
  const file = `voor-opdrachtgevers${lang}.md`;
  const doc = readFileSync(path.resolve(import.meta.dirname, "../public", file), "utf8");
  test(`every standard widget is in ${file}`, () => {
    const missing = Object.values(standardWidgets)
      .map((w) => w.label.replace(/\s*\(.*\)$/, ""))
      .filter((label) => !doc.includes(`**${label}`));
    assert.deepEqual(missing, []);
  });
  test(`every plugin on /plugins is a module in ${file}`, () => {
    const section = doc.split(/^### /m).find((s) => /^Modu/.test(s)) ?? "";
    const modules = section.match(/^- \*\*/gm)?.length ?? 0;
    assert.equal(modules, pluginNames.length, `modules in ${file}, plugins: ${pluginNames.join(", ")}`);
  });
  test(`${file} has the same outline as the Dutch one (sections, table rows, template headings)`, () => {
    const nl = readFileSync(path.resolve(import.meta.dirname, "../public/voor-opdrachtgevers.md"), "utf8");
    const shape = (s: string) => [s.match(/^## /gm)?.length, s.match(/^\| /gm)?.length, s.match(/^- \*\*/gm)?.length];
    assert.deepEqual(shape(doc), shape(nl));
  });
}
