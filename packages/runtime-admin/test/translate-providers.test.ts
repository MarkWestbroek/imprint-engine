import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { availableTranslators, claudeRequest, claudeUsage, translateTexts, translateWithUsage, usageNote } from "../src/translate/providers";

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
  delete process.env.TRANSLATE_DEEPL_API_KEY;
  delete process.env.TRANSLATE_ANTHROPIC_API_KEY;
});

describe("translation services", () => {
  it("offers a service only when its key is set", () => {
    assert.deepEqual(availableTranslators(), []);
    process.env.TRANSLATE_DEEPL_API_KEY = "k:fx";
    assert.deepEqual(availableTranslators().map((t) => t.id), ["deepl"]);
    process.env.TRANSLATE_ANTHROPIC_API_KEY = "k";
    assert.deepEqual(availableTranslators().map((t) => t.id), ["claude", "deepl"]);
  });

  it("DeepL: sends the texts as a list to the host of the plan, and returns them in order", async () => {
    process.env.TRANSLATE_DEEPL_API_KEY = "geheim:fx";
    let seen: { url: string; body: Record<string, unknown>; auth: string } | undefined;
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      seen = { url, body: JSON.parse(String(init.body)), auth: (init.headers as Record<string, string>).Authorization! };
      return new Response(JSON.stringify({ translations: [{ text: "Hallo" }, { text: "Wereld" }] }), { status: 200 });
    }) as never;
    assert.deepEqual(await translateTexts("deepl", ["Hello", "World"], "en", "nl"), ["Hallo", "Wereld"]);
    assert.equal(seen!.url, "https://api-free.deepl.com/v2/translate");
    assert.deepEqual(seen!.body, { text: ["Hello", "World"], source_lang: "EN", target_lang: "NL", preserve_formatting: true });
    assert.equal(seen!.auth, "DeepL-Auth-Key geheim:fx");
  });

  it("DeepL: an error never contains the key, and a short answer is refused", async () => {
    process.env.TRANSLATE_DEEPL_API_KEY = "geheim";
    globalThis.fetch = (async () => new Response("no", { status: 403 })) as never;
    await assert.rejects(translateTexts("deepl", ["a"], "en", "nl"), (e: Error) => !e.message.includes("geheim") && /refused the key/.test(e.message));
    globalThis.fetch = (async () => new Response(JSON.stringify({ translations: [{ text: "x" }] }), { status: 200 })) as never;
    await assert.rejects(translateTexts("deepl", ["a", "b"], "en", "nl"), /returned 1 texts for 2/);
  });

  it("DeepL: the usage is the number of characters sent", async () => {
    process.env.TRANSLATE_DEEPL_API_KEY = "k";
    globalThis.fetch = (async () => new Response(JSON.stringify({ translations: [{ text: "Hallo" }, { text: "Café" }] }), { status: 200 })) as never;
    const made = await translateWithUsage("deepl", ["Hello", "Café"], "en", "nl");
    assert.deepEqual(made.usage, { provider: "deepl", characters: 9 });
    assert.equal(usageNote(made.usage), "DeepL: 9 characters of the quota");
  });

  it("Claude: a changed text goes with what it was and how that was translated", () => {
    const plain = claudeRequest(["Hello"], "en", "nl");
    assert.equal(plain.content, '["Hello"]');
    assert.ok(!plain.system.includes("previousTranslation"));
    const revise = claudeRequest(["Stay tuned", "New here?"], "en", "nl", [{ sourceBefore: "The dates may still change", before: "De data kunnen nog wijzigen" }, null]);
    assert.deepEqual(JSON.parse(revise.content), [{ text: "Stay tuned", previousSource: "The dates may still change", previousTranslation: "De data kunnen nog wijzigen" }, "New here?"]);
    assert.match(revise.system, /change only what the change in the source asks for/);
    assert.match(revise.system, /from English to Dutch/);
  });

  it("Claude: the cost is tokens times the list price of the model that answered", () => {
    // 2,000 in at $4 and 1,500 out at $20 per million: $0.008 + $0.030.
    const usage = claudeUsage("claude-opus-5-6", { input_tokens: 2000, output_tokens: 1500, iterations: null });
    assert.deepEqual(usage, { provider: "claude", model: "claude-opus-5-6", inputTokens: 2000, outputTokens: 1500, costMicro: 38000 });
    assert.equal(usageNote(usage), "Claude (claude-opus-5-6): 2,000 tokens in, 1,500 out, about $0.04");
    assert.equal(claudeUsage("claude-opus-5", { input_tokens: 1_000_000, output_tokens: 0 }).costMicro, 5_000_000, "the longest matching id decides");
  });

  it("Claude: a request another model took over counts every attempt, each at its own price", () => {
    const usage = claudeUsage("claude-opus-4-8", {
      input_tokens: 1000,
      output_tokens: 800,
      iterations: [
        { type: "message", model: "claude-opus-5-6", input_tokens: 1000, output_tokens: 100 },
        { type: "fallback_message", model: "claude-opus-4-8", input_tokens: 1000, output_tokens: 800 },
      ],
    });
    // 1,000×4 + 100×20 for the attempt that declined, 1,000×5 + 800×25 for the one that answered.
    assert.deepEqual([usage.inputTokens, usage.outputTokens, usage.costMicro], [2000, 900, 31000]);
  });

  it("Claude: a model without a known price gives tokens and no amount", () => {
    const usage = claudeUsage("claude-next-9", { input_tokens: 10, output_tokens: 20 });
    assert.equal(usage.costMicro, undefined);
    assert.equal(usageNote(usage), "Claude (claude-next-9): 10 tokens in, 20 out, price unknown");
  });

  it("nothing to translate asks no service", async () => {
    globalThis.fetch = (async () => assert.fail("no request expected")) as never;
    assert.deepEqual(await translateTexts("deepl", [], "en", "nl"), []);
  });
});
