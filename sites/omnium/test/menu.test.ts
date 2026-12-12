import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { menuToNav } from "../src/components/site-chrome";

/** The menu's page references get the language's prefix; free URLs do not. */
describe("Omnium site: menu links per language", () => {
  const menu = {
    name: "main",
    items: [
      { label: "Home", page: "home" },
      { label: "Modelling", page: "modelleren", children: [{ label: "Forms", page: "modelleren/formulieren" }] },
      { label: "Elsewhere", url: "https://example.org" },
    ],
  };

  it("links to the Dutch pages without a prefix", () => {
    assert.deepEqual(
      menuToNav(menu).map((n) => [n.href, n.children]),
      [["/", []], ["/modelleren", ["/modelleren/formulieren"]], ["https://example.org", []]],
    );
  });

  it("links to the English pages under /en", () => {
    assert.deepEqual(
      menuToNav(menu, "/en").map((n) => [n.href, n.children]),
      [["/en", []], ["/en/modelleren", ["/en/modelleren/formulieren"]], ["https://example.org", []]],
    );
  });
});
