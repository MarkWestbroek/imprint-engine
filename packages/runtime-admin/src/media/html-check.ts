import { parse, type DefaultTreeAdapterTypes as Tree } from "parse5";
import type { HtmlFinding } from "@imprint/content-core";

/**
 * Reads an HTML page of the library at upload and says what an administrator
 * should know: what looks wrong, what the sandbox will stop
 * (`HTML_CSP` in admin-server/media.ts), and what a visitor would miss.
 *
 * It informs and never refuses, and it is not a virus scanner: script that
 * hides what it does passes unseen. What keeps the site safe is the sandbox.
 */

const EXAMPLES = 5;
const short = (s: string) => { const one = s.replace(/\s+/g, " ").trim(); return one.length > 90 ? `${one.slice(0, 89)}…` : one; };
const inline = (url: string) => /^(data|blob):/i.test(url.trim());
const googleFonts = (url: string) => /^(https:)?\/\/fonts\.googleapis\.com\//i.test(url.trim());
const googleFontFile = (url: string) => /^(https:)?\/\/fonts\.gstatic\.com\//i.test(url.trim());

type Rule = { id: string; level: HtmlFinding["level"]; text: string };
const RULES = {
  password: { level: "look", text: "Asks for a password or payment details. Make sure visitors cannot take it for a sign-in of this site." },
  leaves: { level: "look", text: "Can send the visitor to another address by itself." },
  hidden: { level: "look", text: "Contains code that is built or decoded while it runs, so it is hard to see what it does." },
  external: { level: "stopped", text: "Loads something from outside the file, which the sandbox stops. Put it inside the file." },
  requests: { level: "stopped", text: "Fetches or sends data, which the sandbox stops." },
  storage: { level: "stopped", text: "Uses cookies or browser storage. The sandbox refuses that with an error, which can stop the script." },
  evals: { level: "stopped", text: "Runs text as code (eval), which the sandbox stops." },
  dialogs: { level: "stopped", text: "Uses alert, confirm or prompt, which the sandbox does not show." },
  form: { level: "stopped", text: "Has a form; sending it does nothing in the sandbox." },
  frames: { level: "stopped", text: "Shows another page or object inside it, which the sandbox stops." },
  relative: { level: "stopped", text: "Links to a page without a full address (https://…); those links do not work from the library." },
  target: { level: "note", text: "Links that open inside the frame. Add target=\"_blank\" to open them in a new tab." },
  title: { level: "note", text: "Has no title." },
  lang: { level: "note", text: "Does not say its language (<html lang=\"…\">); screen readers need it." },
  viewport: { level: "note", text: "Has no viewport setting, so it shows tiny on a phone." },
  alt: { level: "note", text: "Pictures without a description (alt)." },
  canvas: { level: "note", text: "Drawings (canvas) without a description (aria-label)." },
  motion: { level: "note", text: "Moves by itself without regard for visitors who asked for less motion (prefers-reduced-motion)." },
} satisfies Record<string, Omit<Rule, "id">>;
type RuleId = keyof typeof RULES;

/** What script gives away about itself; each match is shown as an example. */
const SCRIPT: [RuleId, RegExp][] = [
  ["leaves", /\b(?:(?:window|document|self|top|parent)\.)location(?:\.href)?\s*=(?!=)[^;\n]*|\blocation\.(?:href\s*=(?!=)|assign\(|replace\()[^;\n]*|\bwindow\.open\([^;\n]*/g],
  ["requests", /\bfetch\s*\([^;\n]*|\bnew\s+(?:XMLHttpRequest|WebSocket|EventSource|WebTransport)\b[^;\n]*|\bsendBeacon\s*\([^;\n]*/g],
  ["storage", /\b(?:localStorage|sessionStorage|indexedDB)\b|\bdocument\.cookie\b/g],
  ["evals", /\beval\s*\([^;\n]*|\bnew\s+Function\s*\([^;\n]*/g],
  ["dialogs", /(?<![\w.$])(?:window\.)?(?:alert|confirm|prompt)\s*\([^;\n]*/g],
  ["hidden", /\batob\s*\([^;\n]*|\bunescape\s*\([^;\n]*|\bString\.fromCharCode\s*\((?:\s*\d+\s*,){7}[^;\n]*|(?:\\x[0-9a-f]{2}){20}/gi],
  ["external", /\bimport\s*\(?\s*["'](?!data:|blob:)[^"']+["']|\bfrom\s*["'](?:https?:)?\/\/[^"']+["']|\bimportScripts\s*\([^;\n]*/g],
];

export function checkHtmlPage(html: string): HtmlFinding[] {
  const found = new Map<RuleId, Set<string>>();
  const add = (id: RuleId, what = "") => {
    const list = found.get(id) ?? found.set(id, new Set()).get(id)!;
    if (what) list.add(short(what));
  };
  const load = (url: string) => url.trim() && !inline(url) && add("external", url);

  let lang = false;
  let title = false;
  let viewport = false;
  let moves = false;
  let calm = false;

  const css = (text: string) => {
    if (/prefers-reduced-motion/.test(text)) calm = true;
    if (/animation(-name)?\s*:/.test(text)) moves = true;
    for (const m of text.matchAll(/@import\s+(?:url\(\s*)?["']?([^"')\s;]+)/gi)) if (!googleFonts(m[1]!)) load(m[1]!);
    for (const m of text.replace(/@import[^;]*;?/gi, "").matchAll(/url\(\s*["']?([^"')]+)/gi)) if (!m[1]!.startsWith("#") && !googleFontFile(m[1]!)) load(m[1]!);
  };
  const script = (text: string) => {
    if (/prefers-reduced-motion/.test(text)) calm = true;
    if (/requestAnimationFrame|setInterval/.test(text)) moves = true;
    for (const [id, re] of SCRIPT) for (const m of text.matchAll(re)) add(id, m[0]);
  };

  const element = (el: Tree.Element) => {
    const attr = Object.fromEntries(el.attrs.map((a) => [a.name, a.value])) as Record<string, string | undefined>;
    const text = () => el.childNodes.map((c) => ("value" in c ? c.value : "")).join("");
    if (attr.style) css(attr.style);
    for (const a of el.attrs) {
      if (/^on[a-z]+$/.test(a.name)) script(a.value);
      if (/^\s*javascript:/i.test(a.value)) script(a.value);
    }
    switch (el.tagName) {
      case "html": lang = Boolean(attr.lang?.trim()); break;
      case "title": title ||= Boolean(text().trim()); break;
      case "meta":
        if (attr.name?.toLowerCase() === "viewport") viewport = true;
        if (attr["http-equiv"]?.toLowerCase() === "refresh" && /url\s*=/i.test(attr.content ?? "")) add("leaves", attr.content);
        break;
      case "style": css(text()); break;
      case "script":
        if (attr.src !== undefined) add("external", attr.src);
        else if (!attr.type || /javascript|module/i.test(attr.type)) script(text());
        break;
      case "link": if (/\bstylesheet\b/i.test(attr.rel ?? "") && attr.href && !googleFonts(attr.href)) load(attr.href); break;
      case "img":
        if (attr.alt === undefined && attr["aria-hidden"] !== "true") add("alt", attr.src && inline(attr.src) ? "a picture in the file" : attr.src);
      // falls through: an image loads like the rest
      case "source": case "video": case "audio": case "track": case "image":
        for (const url of [attr.src, attr.poster, el.tagName === "image" ? (attr.href ?? attr["xlink:href"]) : undefined]) if (url) load(url);
        // A data: address holds a comma itself.
        if (attr.srcset && !attr.srcset.includes("data:")) for (const part of attr.srcset.split(",")) load(part.trim().split(/\s+/)[0]!);
        break;
      case "iframe": case "object": case "embed": case "frame": add("frames", attr.src ?? attr.data ?? `<${el.tagName}>`); break;
      case "form": add("form", attr.action ? `to ${attr.action}` : ""); break;
      case "input":
        if (attr.type?.toLowerCase() === "password" || /\bcc-|password/i.test(attr.autocomplete ?? "")) add("password", attr.placeholder ?? attr.name ?? attr.autocomplete);
        break;
      case "a": {
        const href = attr.href?.trim();
        if (!href || href.startsWith("#") || /^(mailto|tel|javascript|data):/i.test(href)) break;
        if (!/^(https?:)?\/\//i.test(href)) add("relative", href);
        else if (attr.target?.toLowerCase() !== "_blank") add("target", href);
        break;
      }
      case "canvas": if (!attr["aria-label"] && !attr["aria-labelledby"] && attr["aria-hidden"] !== "true" && el.childNodes.length === 0) add("canvas", attr.id ? `#${attr.id}` : ""); break;
    }
  };
  // A list instead of recursion: a page may nest as deep as it likes.
  const todo: Tree.Node[] = [parse(html)];
  while (todo.length > 0) {
    const node = todo.pop()!;
    if ("tagName" in node) element(node);
    if ("content" in node) todo.push(node.content);
    if ("childNodes" in node) for (let i = node.childNodes.length - 1; i >= 0; i--) todo.push(node.childNodes[i]!);
  }
  if (!title) add("title");
  if (!lang) add("lang");
  if (!viewport) add("viewport");
  if (moves && !calm) add("motion");

  return (Object.keys(RULES) as RuleId[]).flatMap((id) => {
    const list = found.get(id);
    return list ? [{ level: RULES[id].level, text: RULES[id].text, count: list.size, examples: [...list].slice(0, EXAMPLES) }] : [];
  });
}
