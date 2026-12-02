import assert from "node:assert/strict";
import { test } from "node:test";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { WidgetTypeDef } from "@imprint/content-core";
import type { WidgetContext } from "@imprint/runtime-admin";

import { standardWidgets, standardWidgetsWithoutExample } from "../src/schemas";
import { standardViewers } from "../src/viewers";

/**
 * Every standard widget either has an `example` or is listed, with the
 * reason, in `standardWidgetsWithoutExample`. A new widget with neither
 * fails here, so a widget catalogue never has a silent gap.
 */

const defs = Object.values(standardWidgets) as WidgetTypeDef[];
const ctx = { locale: "en" } as unknown as WidgetContext;

test("each standard widget has an example or a reason why not, never both", () => {
  for (const def of defs) {
    const reason = standardWidgetsWithoutExample[def.name];
    if (def.example === undefined) assert.ok(reason, `widget "${def.name}" has no example and no reason in standardWidgetsWithoutExample`);
    else assert.equal(reason, undefined, `widget "${def.name}" has an example and is also listed as having none`);
  }
  for (const name of Object.keys(standardWidgetsWithoutExample)) {
    assert.ok(name in standardWidgets, `standardWidgetsWithoutExample names "${name}", which is not a standard widget`);
  }
});

test("each example is a valid config and the viewer draws it without a site", async () => {
  for (const def of defs) {
    if (def.example === undefined) continue;
    const config = def.configSchema.parse(def.example);
    const viewer = standardViewers[def.name as keyof typeof standardViewers] as (p: { config: unknown; ctx: WidgetContext }) => ReactElement | Promise<ReactElement>;
    const html = renderToStaticMarkup(await viewer({ config, ctx }));
    assert.ok(html.length > 0, `the "${def.name}" example renders something`);
    assert.doesNotMatch(html, /asset:/, `the "${def.name}" example refers to no library asset`);
  }
});
