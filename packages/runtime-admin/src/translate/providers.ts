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

/**
 * What one translation used. Claude reports tokens; with a price known for
 * the model that answered, `costMicro` is the cost in millionths of a US
 * dollar at list price (an estimate: the invoice is in the Claude Console).
 * DeepL bills the characters sent; its price depends on the plan, so no cost.
 */
export type TranslationUsage = { provider: TranslatorId; model?: string; inputTokens?: number; outputTokens?: number; characters?: number; costMicro?: number };

/**
 * What a text replaces: the source text it was before and how that was
 * translated. With it, a service that can (Claude) changes the existing
 * translation only where the source changed, instead of writing a new one.
 */
export type TranslationHint = { sourceBefore: string; before: string } | null;

export async function translateWithUsage(
  id: TranslatorId,
  texts: readonly string[],
  from: string,
  to: string,
  /** One per text, in order; null or absent = a fresh translation. DeepL translates every text afresh. */
  hints?: readonly TranslationHint[]
): Promise<{ texts: string[]; usage: TranslationUsage }> {
  if (texts.length === 0) return { texts: [], usage: { provider: id } };
  const out = id === "claude" ? await withClaude(texts, from, to, hints) : await withDeepl(texts, from, to);
  if (out.texts.length !== texts.length) throw new Error(`The translation service returned ${out.texts.length} texts for ${texts.length}`);
  return out;
}

export async function translateTexts(id: TranslatorId, texts: readonly string[], from: string, to: string): Promise<string[]> {
  return (await translateWithUsage(id, texts, from, to)).texts;
}

/** List prices in US dollars per million tokens, input and output; the longest matching model id wins. */
const CLAUDE_PRICES: [id: string, input: number, output: number][] = [
  ["claude-fable-5-2", 8, 40],
  ["claude-mythos-5-2", 8, 40],
  ["claude-fable-5", 10, 50],
  ["claude-mythos-5", 10, 50],
  ["claude-opus-5-6", 4, 20],
  ["claude-opus-5-5", 4, 20],
  ["claude-opus-5", 5, 25],
  ["claude-opus-4", 5, 25],
  ["claude-sonnet-5", 2, 10],
  ["claude-sonnet-4-6", 3, 15],
  ["claude-haiku-5-5", 0.1, 0.5],
  ["claude-haiku-4-5", 1, 5],
];
const claudePrice = (model: string) => [...CLAUDE_PRICES].sort((a, b) => b[0].length - a[0].length).find(([id]) => model.startsWith(id));

type ClaudeTokens = { model?: string | null; input_tokens?: number | null; output_tokens?: number | null; cache_creation_input_tokens?: number | null; cache_read_input_tokens?: number | null };

/**
 * Tokens and cost of one answer. A request another model took over lists
 * every attempt in `usage.iterations`, each with its own model: all of them
 * are counted. One attempt without a known price leaves the cost open.
 */
export function claudeUsage(model: string, usage: ClaudeTokens & { iterations?: unknown }): TranslationUsage {
  const listed = Array.isArray(usage.iterations) ? (usage.iterations as ClaudeTokens[]).filter((i) => typeof i?.input_tokens === "number") : [];
  const parts = listed.length > 0 ? listed : [usage];
  let inputTokens = 0;
  let outputTokens = 0;
  let cost: number | undefined = 0;
  for (const part of parts) {
    const written = part.cache_creation_input_tokens ?? 0;
    const read = part.cache_read_input_tokens ?? 0;
    const input = part.input_tokens ?? 0;
    const output = part.output_tokens ?? 0;
    inputTokens += input + written + read;
    outputTokens += output;
    const price = claudePrice(part.model ?? model);
    // A dollar per million tokens is a millionth of a dollar per token.
    cost = price && cost !== undefined ? cost + (input + written * 1.25 + read * 0.1) * price[1] + output * price[2] : undefined;
  }
  return { provider: "claude", model, inputTokens, outputTokens, ...(cost === undefined ? {} : { costMicro: Math.round(cost) }) };
}

const count = (n: number) => n.toLocaleString("en-US");
export const dollars = (micro: number) => `$${(micro / 1e6).toFixed(micro < 10_000 ? 4 : 2)}`;

/** One line for the editor: what the translation just made used. */
export function usageNote(usage: TranslationUsage): string {
  if (usage.provider === "deepl") return `DeepL: ${count(usage.characters ?? 0)} characters of the quota`;
  const tokens = `${count(usage.inputTokens ?? 0)} tokens in, ${count(usage.outputTokens ?? 0)} out`;
  return `Claude (${usage.model ?? "model unknown"}): ${tokens}, ${usage.costMicro === undefined ? "price unknown" : `about ${dollars(usage.costMicro)}`}`;
}

/** What Claude is asked: the instruction and the texts, with what a text replaces where that is known. */
export function claudeRequest(texts: readonly string[], from: string, to: string, hints?: readonly TranslationHint[]): { system: string; content: string } {
  const revising = Boolean(hints?.some(Boolean));
  const system =
    `You translate the texts of a website from ${languageName(from)} to ${languageName(to)}. ` +
    (revising
      ? "The input is a JSON array with one item per text: page titles, descriptions, headings, button labels and Markdown passages of one page. " +
        "An item is either a string, or an object with `text` (the text to translate), `previousSource` (what the text said before an editor changed it) and `previousTranslation` (the existing translation of that earlier text). " +
        "For an object, bring the existing translation in line with the new text: change only what the change in the source asks for, and keep the wording of the rest, which an editor may have chosen with care. " +
        "If the text was rewritten altogether, translate it afresh. "
      : "The input is a JSON array of strings: page titles, descriptions, headings, button labels and Markdown passages of one page. ") +
    "Return the translations as a JSON array of the same length and in the same order. " +
    "Write the way a careful native editor of the target language would for this site: natural, not word for word, and consistent across the texts. " +
    "Keep Markdown markup exactly as it is, and leave link targets, e-mail addresses, proper names and brand names unchanged; translate only the link text. " +
    "A string that needs no translation is returned as it is.";
  const items = texts.map((text, i) => {
    const hint = hints?.[i];
    return hint ? { text, previousSource: hint.sourceBefore, previousTranslation: hint.before } : text;
  });
  return { system, content: JSON.stringify(items) };
}

async function withClaude(texts: readonly string[], from: string, to: string, hints?: readonly TranslationHint[]): Promise<{ texts: string[]; usage: TranslationUsage }> {
  const apiKey = env("TRANSLATE_ANTHROPIC_API_KEY");
  if (!apiKey) throw new Error("Claude is not configured on this site");
  const client = new Anthropic({ apiKey });
  const request = claudeRequest(texts, from, to, hints);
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
      system: request.system,
      messages: [{ role: "user", content: request.content }],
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
  return { texts: list, usage: claudeUsage(response.model, response.usage) };
}

/** DeepL's codes: upper case, and a variant where it wants one as a target. */
const deeplTarget = (code: string) => ({ en: "EN-GB", pt: "PT-PT" })[code] ?? code.toUpperCase();

async function withDeepl(texts: readonly string[], from: string, to: string): Promise<{ texts: string[]; usage: TranslationUsage }> {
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
  // DeepL bills the characters of the source texts.
  const characters = texts.reduce((n, t) => n + [...t].length, 0);
  return { texts: (body.translations ?? []).map((t) => String(t.text ?? "")), usage: { provider: "deepl", characters } };
}
