import type { Theme } from "@imprint/content-core";
import { ThemeSwitcher } from "./theme-switcher";

/**
 * Theming: a theme is content (design tokens as data); this renders every
 * theme as CSS custom properties on `[data-theme="<name>"]`. Components only
 * ever use token classes (bg-background, text-accent, …), so switching the
 * attribute restyles the whole site instantly — the `:root` values in
 * globals.css stay the no-JS/default fallback.
 */
export function ThemeStyles({ themes }: { themes: Theme[] }) {
  const css = themes
    .map((t) => {
      const c = t.colors;
      const fonts = [
        t.fonts.sans && `--sans:${t.fonts.sans};`,
        t.fonts.mono && `--mono:${t.fonts.mono};`,
      ]
        .filter(Boolean)
        .join("");
      return (
        `[data-theme="${t.name}"]{` +
        `--background:${c.background};--surface:${c.surface};--border:${c.border};` +
        `--foreground:${c.foreground};--muted:${c.muted};--accent:${c.accent};` +
        `--accent-strong:${c.accentStrong};--accent-2:${c.accent2 || c.accent};${fonts}` +
        (isLight(c.background) ? "--icon-for-dark:none;--icon-for-light:block;" : "") +
        "}"
      );
    })
    .join("\n");
  return <style>{css}</style>;
}

/**
 * Is this background light? For a hex colour (#rgb or #rrggbb): its relative
 * luminance (WCAG) above the middle. Any other notation counts as dark, which
 * is the site's default — so an icon drawn for dark keeps showing.
 */
export function isLight(color: string): boolean {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
  if (!m) return false;
  const hex = m[1]!.length === 3 ? [...m[1]!].map((d) => d + d).join("") : m[1]!;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! > 0.5;
}

/**
 * Applies the saved choice before first paint (inline, blocking, at the top
 * of <body>) so there's no flash of the default theme.
 */
export function ThemeInit() {
  const js =
    "try{var t=localStorage.getItem('imprint-theme');" +
    "if(t)document.documentElement.setAttribute('data-theme',t);}catch(e){}";
  return <script dangerouslySetInnerHTML={{ __html: js }} />;
}

export { ThemeSwitcher };
