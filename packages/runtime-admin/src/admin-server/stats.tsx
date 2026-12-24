import { promises as fs } from "node:fs";
import path from "node:path";
import type { SearchStats, TranslationStats } from "@imprint/content-core/user-store";
import type { AdminContext } from "../admin-context";
import { StatsView } from "../admin/stats-view";
import { dollars } from "../translate/providers";

/**
 * `/admin/stats` (core; reached through the site's `[type]` route, so every
 * site has it): what visitors searched for, from the site's own search log,
 * and the visits report GoAccess makes from the web server's access log
 * (deploy/vps/stats.sh), when the instance is told where it is
 * (`stats.reportDir` in imprint.config.ts). Machines are counted, not listed.
 * Below it: what the studio's translate button spent, when it was used.
 */
export async function StatsScreen({ admin }: { admin: AdminContext }) {
  const users = admin.imprint.users;
  const now = Date.now();
  const periods: { label: string; days: number }[] = [
    { label: "Afgelopen 7 dagen", days: 7 },
    { label: "Afgelopen 30 dagen", days: 30 },
    { label: "Afgelopen jaar", days: 365 },
  ];
  const searches: { label: string; stats: SearchStats }[] = users
    ? await Promise.all(periods.map(async (p) => ({ label: p.label, stats: await users.searchStats(new Date(now - p.days * 864e5)) })))
    : [];
  const translations: { label: string; stats: TranslationStats }[] = users
    ? await Promise.all(periods.map(async (p) => ({ label: p.label, stats: await users.translationStats(new Date(now - p.days * 864e5)) })))
    : [];
  const report = await readReport(admin.imprint.stats.reportDir);
  const site = await admin.imprint.store.getSiteConfig();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Statistieken{site.name ? <span className="hidden print:inline"> · {site.name}</span> : null}</h1>
      <StatsView
        searches={searches.map((s, i) => ({ label: s.label, days: periods[i]!.days, stats: { ...s.stats, since: s.stats.since.toISOString() } }))}
        report={report}
        site={admin.imprint.id}
      />
      <TranslationCosts periods={translations} />
    </div>
  );
}

const SERVICE_NAMES: Record<string, string> = { claude: "Claude", deepl: "DeepL" };

/**
 * What the machine translations cost, per period and per service; absent
 * until the button has been used. Claude's cost is tokens times list price
 * (an estimate: the invoice is in the Claude Console); DeepL bills by
 * character on a plan, so its characters are shown and no amount.
 */
export function TranslationCosts({ periods }: { periods: { label: string; stats: TranslationStats }[] }) {
  if (!periods.some((p) => p.stats.count > 0)) return null;
  const n = (v: number) => v.toLocaleString("nl-NL");
  return (
    <section className="space-y-2">
      <h2 className="text-lg font-semibold">Automatische vertalingen</h2>
      <table className="w-full text-left text-sm">
        <thead className="text-muted">
          <tr>
            <th className="py-1 pr-4 font-normal">Periode</th>
            <th className="py-1 pr-4 font-normal">Dienst</th>
            <th className="py-1 pr-4 text-right font-normal">Vertalingen</th>
            <th className="py-1 pr-4 text-right font-normal">Verbruik</th>
            <th className="py-1 text-right font-normal">Kosten (schatting)</th>
          </tr>
        </thead>
        <tbody>
          {periods.flatMap((p) =>
            p.stats.services.map((s) => (
              <tr key={p.label + s.provider} className="border-t border-line">
                <td className="py-1 pr-4">{p.label}</td>
                <td className="py-1 pr-4">{SERVICE_NAMES[s.provider] ?? s.provider}</td>
                <td className="py-1 pr-4 text-right">{n(s.count)}</td>
                <td className="py-1 pr-4 text-right">
                  {s.characters > 0 ? `${n(s.characters)} tekens` : `${n(s.inputTokens)} tokens in, ${n(s.outputTokens)} uit`}
                </td>
                <td className="py-1 text-right">
                  {s.unpriced === s.count ? "—" : dollars(s.costMicro)}
                  {s.unpriced > 0 && s.unpriced < s.count ? ` (${n(s.unpriced)} zonder prijs)` : ""}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      <p className="text-xs text-muted">
        De kosten van Claude zijn berekend uit het aantal tokens en de catalogusprijs in dollars; de rekening staat in de Claude Console. DeepL rekent per teken binnen een abonnement.
      </p>
    </section>
  );
}

type Report = { html: string; updated: string } | { missing: string };

async function readReport(dir: string | null): Promise<Report> {
  if (!dir) return { missing: "Er is geen bezoekrapport ingesteld voor deze site (stats.reportDir)." };
  const file = path.join(dir, "index.html");
  try {
    const [html, stat] = await Promise.all([fs.readFile(file, "utf8"), fs.stat(file)]);
    return { html, updated: stat.mtime.toISOString() };
  } catch {
    return { missing: "Het bezoekrapport is er nog niet; het wordt elk uur bijgewerkt uit het toegangslog van de webserver." };
  }
}
