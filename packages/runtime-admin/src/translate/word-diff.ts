/**
 * The words two short texts share and differ in, for showing a change: the
 * old text with what went struck out, the new one with what came marked.
 * Pure; a long text is not compared word by word.
 */
export type DiffPart = { text: string; changed: boolean };

const tokens = (s: string) => s.match(/\s+|[^\s]+/g) ?? [];
const MAX = 600;

/** White space between two changed stretches belongs to the change: one mark, not a mark per word. */
function joined(parts: DiffPart[]): DiffPart[] {
  const out: DiffPart[] = [];
  parts.forEach((part, i) => {
    const between = !part.changed && /^\s+$/.test(part.text) && parts[i - 1]?.changed && parts[i + 1]?.changed;
    const changed = part.changed || Boolean(between);
    const last = out[out.length - 1];
    if (last && last.changed === changed) last.text += part.text;
    else out.push({ text: part.text, changed });
  });
  return out;
}

export function wordDiff(before: string, after: string): { before: DiffPart[]; after: DiffPart[] } {
  const a = tokens(before);
  const b = tokens(after);
  if (a.length > MAX || b.length > MAX) return { before: [{ text: before, changed: before !== after }], after: [{ text: after, changed: before !== after }] };
  // Longest common subsequence, by table.
  const rows = a.length + 1;
  const cols = b.length + 1;
  const table = new Uint16Array(rows * cols);
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) table[i * cols + j] = a[i] === b[j] ? table[(i + 1) * cols + j + 1]! + 1 : Math.max(table[(i + 1) * cols + j]!, table[i * cols + j + 1]!);
  const left: DiffPart[] = [];
  const right: DiffPart[] = [];
  const push = (list: DiffPart[], text: string, changed: boolean) => {
    const last = list[list.length - 1];
    if (last && last.changed === changed) last.text += text;
    else list.push({ text, changed });
  };
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push(left, a[i]!, false);
      push(right, b[j]!, false);
      i++;
      j++;
    } else if (table[(i + 1) * cols + j]! >= table[i * cols + j + 1]!) push(left, a[i++]!, true);
    else push(right, b[j++]!, true);
  }
  while (i < a.length) push(left, a[i++]!, true);
  while (j < b.length) push(right, b[j++]!, true);
  return { before: joined(left), after: joined(right) };
}
