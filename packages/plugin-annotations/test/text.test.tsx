import assert from "node:assert/strict";
import { test } from "node:test";
import { AnnotationText } from "../src/text";

/** The text of an annotation is member input: Markdown, but never raw HTML or a script link. */
async function html(text: string): Promise<string> {
  const { renderToStaticMarkup } = await import("react-dom/server");
  return renderToStaticMarkup(<AnnotationText text={text} />);
}

test("bold, italic and lists render", async () => {
  const out = await html("**vet** en _schuin_\n\n- een\n- twee");
  assert.match(out, /<strong>vet<\/strong>/);
  assert.match(out, /<em>schuin<\/em>/);
  assert.match(out, /<li>een<\/li>/);
});

test("a single Enter stays a line break", async () => {
  assert.match(await html("regel een\nregel twee"), /regel een<br\/>/);
});

test("raw HTML is not rendered", async () => {
  const out = await html('hoi <img src=x onerror="alert(1)"> <script>alert(2)</script> <b>vet</b>');
  assert.doesNotMatch(out, /<img|<script|<b>|onerror/);
});

test("javascript: links lose their href, other links get rel=ugc", async () => {
  const bad = await html("[klik](javascript:alert(1))");
  assert.doesNotMatch(bad, /javascript:/);
  const good = await html("[site](https://example.org)");
  assert.match(good, /href="https:\/\/example.org"/);
  assert.match(good, /rel="ugc nofollow noopener noreferrer"/);
});

test("headings and images are reduced to their text", async () => {
  const out = await html("# Kop\n\n![plaatje](https://example.org/x.png)");
  assert.doesNotMatch(out, /<h1|<img/);
  assert.match(out, /Kop/);
});
