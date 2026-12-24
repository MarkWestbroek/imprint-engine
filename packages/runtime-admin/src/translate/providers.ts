import Anthropic from "@anthropic-ai/sdk";

/**
 * The translation services behind the studio's "Translate" button. A service
 * is offered only when its key is in the environment
 * (`TRANSLATE_ANTHROPIC_API_KEY`, `TRANSLATE_DEEPL_API_KEY`): no key, no
 * button. Texts go out as a list and come back as a list of the same length;
 * the caller puts them back in the page. Nothing here touches the store.
 */

export type TranslatorId = "claude" | "deepl";
export type Translator = { id: TranslatorId; label: string };

const env = (name: string) => process.env[name]?.trim() || undefined;

export function availableTranslators(): Translator[] {
  return [
    ...(env("TRANSLATE_ANTHROPIC_API_KEY") ? [{ id: "claude" as const, label: "Claude" }] : []),
    ...(env("TRANSLATE_DEEPL_API_KEY") ? [{ id: "deepl" as const, label: "DeepL" }] : []),
  ];
}

const languageName = (code: string) => new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code;

export async function translateTexts(id: TranslatorId, texts: readonly string[], from: string, to: string): Promise<string[]> {
  if (texts.length === 0) return [];
  const out = id === "claude" ? await withClaude(texts, from, to) : await withDeepl(texts, from, to);
  if (out.length !== texts.length) throw new Error(`The translation service returned ${out.length} texts for ${texts.length}`);
  return out;
}

async function withClaude(texts: readonly string[], from: string, to: string): Promise<string[]> {
  const apiKey = env("TRANSLATE_ANTHROPIC_API_KEY");
  if (!apiKey) throw new Error("Claude is not configured on this site");
  const client = new Anthropic({ apiKey });
  let response;
  try {
    response = await client.beta.messages.create({
      model: "claude-opus-5-6",
      max_tokens: 16000,
      // A model that declines hands the request to its fallback inside the same call.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: {
        effort: "medium",
        format: {
          type: "json_schema",
          schema: {
            type: "object",
            properties: { translations: { type: "array", items: { type: "string" } } },
            required: ["translations"],
            additionalProperties: false,
          },
        },
      },
      system:
        `You translate the texts of a website from ${languageName(from)} to ${languageName(to)}. ` +
        "The input is a JSON array of strings: page titles, descriptions, headings, button labels and Markdown passages of one page. " +
        "Return the translations as a JSON array of the same length and in the same order. " +
        "Write the way a careful native editor of the target language would for this site: natural, not word for word, and consistent across the texts. " +
        "Keep Markdown markup exactly as it is, and leave link targets, e-mail addresses, proper names and brand names unchanged; translate only the link text. " +
        "A string that needs no translation is returned as it is.",
      messages: [{ role: "user", content: JSON.stringify(texts) }],
    });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) throw new Error("Claude refused the key of this site");
    if (err instanceof Anthropic.RateLimitError) throw new Error("Claude is busy; try again in a minute");
    if (err instanceof Anthropic.APIError) throw new Error(`Claude answered with an error (${err.status ?? "no status"})`);
    throw new Error("Claude could not be reached");
  }
  // Anything but a finished answer (a refusal, a cut-off, a schema failure) is not a translation.
  if (response.stop_reason !== "end_turn") throw new Error(`Claude gave no usable translation (${response.stop_reason})`);
  const text = response.content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("");
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Claude gave no usable translation");
  }
  const list = (parsed as { translations?: unknown }).translations;
  if (!Array.isArray(list) || !list.every((t) => typeof t === "string")) throw new Error("Claude gave no usable translation");
  return list;
}

/** DeepL's codes: upper case, and a variant where it wants one as a target. */
const deeplTarget = (code: string) => ({ en: "EN-GB", pt: "PT-PT" })[code] ?? code.toUpperCase();

async function withDeepl(texts: readonly string[], from: string, to: string): Promise<string[]> {
  const key = env("TRANSLATE_DEEPL_API_KEY");
  if (!key) throw new Error("DeepL is not configured on this site");
  // A key of the free plan ends in ":fx" and has its own host.
  const host = key.endsWith(":fx") ? "api-free.deepl.com" : "api.deepl.com";
  let res: Response;
  try {
    res = await fetch(`https://${host}/v2/translate`, {
      method: "POST",
      headers: { Authorization: `DeepL-Auth-Key ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ text: texts, source_lang: from.toUpperCase(), target_lang: deeplTarget(to), preserve_formatting: true }),
      signal: AbortSignal.timeout(60_000),
    });
  } catch {
    throw new Error("DeepL could not be reached");
  }
  if (res.status === 403) throw new Error("DeepL refused the key of this site");
  if (res.status === 456) throw new Error("The DeepL quota of this site is used up");
  if (!res.ok) throw new Error(`DeepL answered with an error (${res.status})`);
  const body = (await res.json()) as { translations?: { text?: unknown }[] };
  return (body.translations ?? []).map((t) => String(t.text ?? ""));
}
