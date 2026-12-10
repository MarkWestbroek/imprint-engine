import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { bookOrder, folderPath } from "../src/book";
import { WikiFolderSchema, WikiPageSchema } from "../src/schemas";

const folder = (slug: string, title: string, order: number, parent = "") => WikiFolderSchema.parse({ slug, wiki: "w", parent, title, order });
const page = (slug: string, title: string, folder: string, order: number) => WikiPageSchema.parse({ slug, wiki: "w", folder, title, order });

/** The print version of a wiki: the tree as one book, in reading order. */
describe("wiki as a book", () => {
  const folders = [folder("basis", "Basis", 1), folder("verdieping", "Verdieping", 2), folder("details", "Details", 1, "verdieping"), folder("leeg", "Leeg", 3)];
  const pages = [
    page("basis-intro", "Basis", "basis", 0),
    page("tweede", "Tweede", "basis", 2),
    page("eerste", "Eerste", "basis", 1),
    page("diep", "Diep", "details", 0),
    page("los", "Los", "verdwenen-folder", 0),
  ];
  const book = bookOrder(folders, pages);
  const titles = book.map((e) => (e.kind === "folder" ? `[${e.folder.title}]` : e.page.title));

  it("walks folders and pages depth first, by order", () => {
    assert.deepEqual(titles, ["[Basis]", "Eerste", "Tweede", "[Verdieping]", "[Details]", "Diep", "Los"]);
  });

  it("a page with its folder's title is the folder's introduction, not a page of its own", () => {
    const basis = book[0]!;
    assert.equal(basis.kind === "folder" && basis.intro?.slug, "basis-intro");
    assert.ok(!titles.includes("Basis"));
  });

  it("gives the depth for the headings, skips empty folders and ends with pages outside any folder", () => {
    assert.deepEqual(
      book.map((e) => e.depth),
      [0, 1, 1, 0, 1, 2, 0],
    );
    assert.ok(!titles.includes("[Leeg]"));
    assert.equal(titles.at(-1), "Los");
  });

  it("survives a folder cycle", () => {
    const cyclic = [folder("a", "A", 0, "b"), folder("b", "B", 0, "a")];
    // Neither folder is at the top, so nothing is reached through the tree; the page is in an existing folder, so not "outside" either.
    assert.deepEqual(bookOrder(cyclic, [page("p", "P", "a", 0)]), []);
  });

  it("gives one folder's part of the book: what is in and below it, from depth 0", () => {
    const part = bookOrder(folders, pages, "verdieping");
    assert.deepEqual(
      part.map((e) => [e.kind === "folder" ? `[${e.folder.title}]` : e.page.title, e.depth]),
      [["[Details]", 0], ["Diep", 1]],
    );
    // The folder's own introduction is the title of that document, not an entry; pages outside any folder stay out.
    assert.deepEqual(bookOrder(folders, pages, "basis").map((e) => (e.kind === "page" ? e.page.title : "")), ["Eerste", "Tweede"]);
    assert.deepEqual(bookOrder(folders, pages, "bestaat-niet"), []);
  });

  it("names the folders a page is in, top first", () => {
    assert.deepEqual(folderPath("details", folders).map((f) => f.slug), ["verdieping", "details"]);
    assert.deepEqual(folderPath("verdwenen-folder", folders), []);
    const cyclic = [folder("a", "A", 0, "b"), folder("b", "B", 0, "a")];
    assert.equal(folderPath("a", cyclic).length, 2, "a cycle ends");
  });
});
