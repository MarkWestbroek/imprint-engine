/**
 * What went wrong, for the editor. A schema error (zod) arrives as a list of issues; it becomes one line per
 * field ("start: choose a date and a time") instead of the raw JSON.
 */
export function errorText(err: unknown): string {
  const issues = (err as { issues?: { path?: (string | number)[]; message?: string }[] } | null)?.issues;
  if (Array.isArray(issues) && issues.length > 0) {
    return issues.map((i) => `${i.path?.length ? `${i.path.join(".")}: ` : ""}${i.message ?? "not valid"}`).join("\n");
  }
  return err instanceof Error ? err.message : String(err);
}
