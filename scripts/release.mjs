#!/usr/bin/env node
/**
 * Release-ritueel voor de Imprint-engine. Eén commando:
 *
 *   npm run release -- 0.8.0
 *   npm run release -- 0.8.0 --dry-run   laat alleen de nieuwe sectie zien
 *
 * Doet: package-versies bumpen (root + alle workspaces), de notities uit
 * changelog.d/ (één bestand per wijziging) plus wat nog onder [Unreleased]
 * staat onder een nieuwe versiekop in CHANGELOG.md zetten, de bestanden in
 * changelog.d/ weghalen, de lockfile bijwerken, committen en een
 * geannoteerde tag zetten. Pusht NIET — je reviewt eerst, dan
 * `git push origin main --follow-tags`.
 */
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";

const version = process.argv[2]?.replace(/^v/, "");
if (!version || !/^\d+\.\d+\.\d+$/.test(version)) {
  console.error("Gebruik: npm run release -- <major.minor.patch> [--dry-run]   (bijv. 0.8.0)");
  process.exit(1);
}
const tag = `v${version}`;
const dryRun = process.argv.includes("--dry-run");
const run = (cmd) => execSync(cmd, { stdio: "pipe" }).toString().trim();
const date = new Date().toISOString().slice(0, 10);

// Notities per wijziging: changelog.d/<datum>-<onderwerp>.md, nieuwste eerst.
// Elke branch schrijft een eigen bestand, dus CHANGELOG.md botst niet meer.
const fragmentDir = "changelog.d";
const fragments = existsSync(fragmentDir)
  ? readdirSync(fragmentDir)
      .filter((f) => f.endsWith(".md") && f.toLowerCase() !== "readme.md")
      .sort()
      .reverse()
      .map((f) => `${fragmentDir}/${f}`)
  : [];
const fragmentText = (eol) =>
  fragments
    .map((f) => readFileSync(f, "utf8").replace(/\r?\n/g, "\n").trim())
    .filter(Boolean)
    .join("\n")
    .replace(/\n/g, eol);

const changelogPath = "CHANGELOG.md";

if (dryRun) {
  const changelog = readFileSync(changelogPath, "utf8").replace(/\r?\n/g, "\n");
  const unreleased = changelog.split("## [Unreleased]\n")[1]?.split(/\n## \[/)[0].trim() ?? "";
  console.log(`## [${version}] - ${date}`);
  console.log([fragmentText("\n"), unreleased].filter(Boolean).join("\n"));
  console.log(`\n(${fragments.length} bestand(en) uit ${fragmentDir}/; niets gewijzigd)`);
  process.exit(0);
}

// Schone werkboom vereist (anders sleep je onbedoelde wijzigingen mee).
if (run("git status --porcelain")) {
  console.error("Werkboom is niet schoon — commit of stash eerst.");
  process.exit(1);
}
try {
  run(`git rev-parse ${tag}`);
  console.error(`Tag ${tag} bestaat al.`);
  process.exit(1);
} catch {
  /* tag bestaat nog niet — goed */
}

// 1. package-versies gelijktrekken: de root plus élke workspace uit de
//    `workspaces`-globs, zodat een nieuw package niet stil achterblijft.
const pkgs = ["package.json"];
for (const pattern of JSON.parse(readFileSync("package.json", "utf8")).workspaces ?? []) {
  if (!pattern.endsWith("/*")) {
    console.error(`Onverwacht workspace-patroon "${pattern}" — breid release.mjs uit.`);
    process.exit(1);
  }
  const dir = pattern.slice(0, -2);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = `${dir}/${entry.name}/package.json`;
    if (entry.isDirectory() && existsSync(file)) pkgs.push(file);
  }
}
console.log(`Versie ${version} in: ${pkgs.join(", ")}`);
for (const file of pkgs) {
  const pkg = JSON.parse(readFileSync(file, "utf8"));
  pkg.version = version;
  writeFileSync(file, JSON.stringify(pkg, null, 2) + "\n");
}

// 2. CHANGELOG: de notities uit changelog.d/ en de [Unreleased]-inhoud onder
//    een nieuwe versiekop; de bestanden in changelog.d/ gaan daarna weg.
const changelog = readFileSync(changelogPath, "utf8");
if (!changelog.includes("## [Unreleased]")) {
  console.error("CHANGELOG.md mist de '## [Unreleased]'-sectie.");
  process.exit(1);
}
// CRLF-tolerant (Windows-checkouts): match beide regeleindes en behoud de stijl.
const rolled = changelog.replace(/## \[Unreleased\](\r?\n)/, (_, eol) => {
  const nieuw = fragmentText(eol);
  return `## [Unreleased]${eol}${eol}## [${version}] - ${date}${eol}${nieuw ? nieuw + eol : ""}`;
});
if (rolled === changelog) {
  console.error("CHANGELOG-rollover mislukt (patroon niet gevonden) — niets gewijzigd.");
  process.exit(1);
}
writeFileSync(changelogPath, rolled);
for (const f of fragments) rmSync(f);
if (fragments.length) console.log(`${fragments.length} notitie(s) uit ${fragmentDir}/ in de changelog gezet.`);

// 3. Lockfile bijwerken, committen, taggen.
execSync("npm install --package-lock-only", { stdio: "inherit" });
run("git add -A");
run(`git commit -m "Release ${tag}"`);
run(`git tag -a ${tag} -m "${tag}"`);

console.log(`\n✓ ${tag} gecommit en getagd.`);
console.log("  Controleer de CHANGELOG-notities, en push dan:");
console.log("    git push origin main --follow-tags");
