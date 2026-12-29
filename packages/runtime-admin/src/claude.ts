import Anthropic from "@anthropic-ai/sdk";

/**
 * One question to Claude with an answer that follows a schema; the one place
 * that calls the API. The key is per site (`TRANSLATE_ANTHROPIC_API_KEY`,
 * named after its first use). No message to an editor ever holds the key.
 */
export const claudeKey = () => process.env.TRANSLATE_ANTHROPIC_API_KEY?.trim() || undefined;

export async function askClaude(request: {
  system: string;
  content: string;
  schema: Record<string, unknown>;
  /** What the answer is, for the error: "Claude gave no usable translation". */
  what: string;
}): Promise<{ answer: unknown; model: string; usage: Anthropic.Beta.BetaUsage }> {
  const apiKey = claudeKey();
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
      output_config: { effort: "medium", format: { type: "json_schema", schema: request.schema } },
      system: request.system,
      messages: [{ role: "user", content: request.content }],
    });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) throw new Error("Claude refused the key of this site");
    if (err instanceof Anthropic.RateLimitError) throw new Error("Claude is busy; try again in a minute");
    if (err instanceof Anthropic.APIError) throw new Error(`Claude answered with an error (${err.status ?? "no status"})`);
    throw new Error("Claude could not be reached");
  }
  // Anything but a finished answer (a refusal, a cut-off, a schema failure) is not used.
  if (response.stop_reason !== "end_turn") throw new Error(`Claude gave no usable ${request.what} (${response.stop_reason})`);
  const text = response.content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("");
  try {
    return { answer: JSON.parse(text), model: response.model, usage: response.usage };
  } catch {
    throw new Error(`Claude gave no usable ${request.what}`);
  }
}
