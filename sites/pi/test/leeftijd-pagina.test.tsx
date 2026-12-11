import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { ReactElement } from "react";
import { prerenderToNodeStream } from "react-dom/static";
import { FileContentStore } from "@imprint/content-core";
import { PageRenderer, type WidgetContext } from "@imprint/runtime-admin";
import path from "node:path";
import { widgetComponents } from "../src/widgets/components";
import { widgetRegistry } from "../src/widgets/registry";
import { leeftijd } from "../src/lib/leeftijd";

async function renderHtml(element: ReactElement): Promise<string> {
  const { prelude } = await prerenderToNodeStream(element);
  let html = "";
  for await (const chunk of prelude) html += chunk;
  return html;
}

describe("leeftijd in a page: the age, never the birth date", () => {
  it("renders the number on the server and leaves no trace of the date in the HTML", async () => {
    const page = {
      slug: "test",
      title: "Test",
      body: "",
      layout: { rows: [{ cells: [{ span: 1, widgets: [{ type: "text", config: { markdown: "Ik ben {{leeftijd:1969-05-17}} jaar." } }] }] }] },
    };
    const store = new FileContentStore(path.resolve(import.meta.dirname, "../content"), { widgets: widgetRegistry, defaultLocale: "nl", locales: ["nl", "en"] });
    const ctx: WidgetContext = { store, writableStore: null, readOptions: {} };
    const html = await renderHtml(<PageRenderer page={page as never /* only the fields the renderer reads */} viewers={widgetComponents} ctx={ctx} />);
    // React separates adjacent text with <!-- --> comments.
    assert.match(html.replace(/<!-- -->/g, ""), new RegExp(`Ik ben ${leeftijd("1969-05-17", new Date())} jaar\\.`));
    assert.doesNotMatch(html, /1969|05-17|leeftijd/);
  });
});
