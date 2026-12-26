import type { z } from "zod";
import type * as S from "./schemas";

/**
 * One example config per standard widget: what a widget catalogue draws with
 * the real viewer, and what a studio can show when an editor picks a widget.
 * Self-contained on purpose: no library assets, no site content, no network.
 * Pictures are inline SVG placeholders, so an example looks the same on every
 * site. A widget that cannot be shown that way is listed, with the reason, in
 * `standardWidgetsWithoutExample`; the test holds the two together.
 */

type In<T extends z.ZodType> = z.input<T>;

/** A flat placeholder picture: two tones and a few shapes, as a data URI. */
function picture(hue: number, width = 1200, height = 800): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">` +
    `<rect width="${width}" height="${height}" fill="hsl(${hue} 35% 82%)"/>` +
    `<circle cx="${width * 0.72}" cy="${height * 0.3}" r="${height * 0.14}" fill="hsl(${hue} 60% 94%)"/>` +
    `<path d="M0 ${height * 0.78} L${width * 0.3} ${height * 0.42} L${width * 0.52} ${height * 0.66} L${width * 0.7} ${height * 0.5} L${width} ${height * 0.8} V${height} H0Z" fill="hsl(${hue} 30% 46%)"/>` +
    `<path d="M0 ${height * 0.9} L${width * 0.4} ${height * 0.7} L${width} ${height * 0.92} V${height} H0Z" fill="hsl(${hue} 32% 30%)"/>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Sixteen made-up seconds for three voices: a rising scale, long chords, a pulse. */
function exampleScore() {
  const steps = Array.from({ length: 32 }, (_, i) => i);
  return {
    type: "imprint-score",
    version: 1,
    duration: 16,
    sections: [
      { t: 0, name: { en: "Start", nl: "Begin", pl: "Początek" } },
      { t: 8, name: { en: "Together", nl: "Samen", pl: "Razem" } },
    ],
    voices: [
      { name: { en: "Flute", nl: "Fluit", pl: "Flet" }, notes: steps.filter((i) => i % 4 !== 3).map((i) => [i / 2, 0.4, 72 + ((i * 2) % 13), 60 + (i % 8) * 8]) },
      { name: { en: "Strings", nl: "Strijkers", pl: "Smyczki" }, notes: [4, 8, 12].flatMap((t, i) => [48, 55, 64].map((n) => [t, 3.8, n + i, 50 + i * 30])) },
      { name: { en: "Drum", nl: "Trom", pl: "Bęben" }, notes: steps.filter((i) => i >= 16).map((i) => [i / 2, 0.15, 40, i % 4 ? 50 : 120]) },
    ],
  };
}

/** A round placeholder portrait. */
function portrait(hue: number): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">` +
    `<rect width="400" height="400" fill="hsl(${hue} 35% 84%)"/>` +
    `<circle cx="200" cy="160" r="72" fill="hsl(${hue} 30% 42%)"/>` +
    `<path d="M60 400a140 150 0 0 1 280 0Z" fill="hsl(${hue} 30% 42%)"/>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** A wordmark placeholder for the logo cloud. */
function logo(name: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 80">` +
    `<rect x="8" y="22" width="36" height="36" rx="6" fill="#444"/>` +
    `<text x="56" y="50" font-family="sans-serif" font-size="26" font-weight="700" fill="#444">${name}</text>` +
    `</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const photos = [
  { src: picture(200), alt: "Hills under a pale sun, in blue", caption: "Morning" },
  { src: picture(30), alt: "Hills under a pale sun, in orange", caption: "Afternoon" },
  { src: picture(280), alt: "Hills under a pale sun, in purple", caption: "Evening" },
];

export const standardExamples = {
  text: {
    title: "Opening hours",
    markdown: "The reading room is open **every day** from nine to five.\n\n- Bring your own laptop, or borrow one at the desk.\n- Coffee is free, [donations](#) are welcome.",
  } satisfies In<typeof S.TextConfig>,
  table: {
    title: "Timetable",
    headers: ["Day", "Morning", "Afternoon"],
    rows: [
      ["Monday", "Drawing", "Open studio"],
      ["Wednesday", "Ceramics", "Printmaking"],
      ["Friday", "Open studio", "Life drawing"],
    ],
  } satisfies In<typeof S.TableConfig>,
  image: { src: picture(160), alt: "Hills under a pale sun, in green", caption: "A single image with a caption.", maxWidth: 720 } satisfies In<typeof S.ImageConfig>,
  gallery: { title: "Three moments", images: photos, columns: 3 } satisfies In<typeof S.GalleryConfig>,
  carousel: { images: photos } satisfies In<typeof S.CarouselConfig>,
  kanban: {
    title: "This month",
    columns: [
      { title: "To do", cards: [{ text: "Order new shelves" }, { text: "Write the newsletter", tone: "warning" }] },
      { title: "Doing", cards: [{ text: "Repaint the hall", tone: "accent" }] },
      { title: "Done", cards: [{ text: "Fix the doorbell", tone: "success" }] },
    ],
  } satisfies In<typeof S.KanbanConfig>,
  hero: {
    title: "A workshop for *everyone* in the street.",
    subtitle: "Tools, a workbench and neighbours who know how. Open on Saturdays.",
    buttonLabel: "See what we lend",
    buttonUrl: "#",
  } satisfies In<typeof S.HeroConfig>,
  specs: {
    title: "In numbers",
    items: [
      { value: "214", label: "members" },
      { value: "1 380", label: "tools lent this year" },
      { value: "€ 0", label: "to join" },
    ],
  } satisfies In<typeof S.SpecsConfig>,
  accordion: {
    title: "Questions",
    items: [
      { title: "Do I have to be a member?", markdown: "No. Anyone can walk in; members can also borrow tools to take home." },
      { title: "Can children come along?", markdown: "Yes, with an adult. There is a low workbench for them." },
    ],
  } satisfies In<typeof S.AccordionConfig>,
  divider: { style: "scope", size: 2 } satisfies In<typeof S.DividerConfig>,
  callout: {
    title: "Closed on the first Saturday of May",
    markdown: "We are at the street fair that day. Come and find our stand.",
    tone: "info",
    buttonLabel: "Where is the fair?",
    buttonUrl: "#",
  } satisfies In<typeof S.CalloutConfig>,
  treeview: {
    title: "Handbook",
    items: [
      { label: "Getting started", children: [{ label: "Your first visit", href: "#" }, { label: "House rules", href: "#" }] },
      { label: "Tools", children: [{ label: "Woodwork", href: "#" }, { label: "Bicycle repair", href: "#" }] },
    ],
  } satisfies In<typeof S.TreeviewConfig>,
  quote: { text: "I came for a drill and stayed for three years.", source: "A member since the start", variant: "pull" } satisfies In<typeof S.QuoteConfig>,
  code: {
    filename: "greet.ts",
    language: "typescript",
    code: "export function greet(name: string): string {\n  return `Hello, ${name}!`;\n}",
  } satisfies In<typeof S.CodeConfig>,
  mermaid: {
    title: "From idea to shelf",
    code: "flowchart LR\n  idea[Idea] --> sketch[Sketch]\n  sketch --> build[Build]\n  build --> test{Sturdy?}\n  test -- yes --> shelf[On the shelf]\n  test -- no --> sketch",
    theme: "neutral",
  } satisfies In<typeof S.MermaidConfig>,
  tabs: {
    tabs: [
      { label: "Saturday", markdown: "Open workshop from **ten to four**. No booking needed." },
      { label: "Wednesday", markdown: "Repair café from seven in the evening. Bring what is broken." },
      { label: "Other days", markdown: "By appointment, for groups and schools." },
    ],
  } satisfies In<typeof S.TabsConfig>,
  cards: {
    title: "What you can do here",
    columns: 3,
    items: [
      { icon: "🔧", title: "Repair", markdown: "Fix it together, with someone who has done it before." },
      { icon: "🪚", title: "Build", markdown: "A workbench, clamps and saws for your own project." },
      { icon: "📚", title: "Learn", markdown: "Short courses, from sharpening to soldering.", href: "#" },
    ],
  } satisfies In<typeof S.CardsConfig>,
  buttons: {
    items: [
      { label: "Become a member", href: "#", style: "primary" },
      { label: "Plan a visit", href: "#", style: "secondary" },
      { label: "Read the rules", href: "#", style: "ghost" },
    ],
  } satisfies In<typeof S.ButtonsConfig>,
  logos: {
    title: "Made possible by",
    items: ["Northwind", "Oakline", "Brightside", "Fieldwork"].map((name) => ({ src: logo(name), alt: name })),
    columns: 4,
  } satisfies In<typeof S.LogosConfig>,
  timeline: {
    title: "How we got here",
    items: [
      { date: "2019", title: "A shed and six neighbours", markdown: "The first tools were our own." },
      { date: "2022", title: "The old school gym", markdown: "Room for a real workshop.", tone: "info" },
      { date: "2026", title: "Open three days a week", markdown: "With forty volunteers.", tone: "muted" },
    ],
  } satisfies In<typeof S.TimelineConfig>,
  mediatext: {
    title: "The workshop",
    src: picture(100),
    alt: "Hills under a pale sun, in green",
    markdown: "An image beside a text, as one block. Put the picture left or right, and make it a third or half of the width.",
    imageSide: "right",
    buttonLabel: "Take the tour",
    buttonUrl: "#",
  } satisfies In<typeof S.MediaTextConfig>,
  people: {
    title: "Who you will meet",
    columns: 3,
    items: [
      { name: "Noor", role: "Woodwork", photo: portrait(200), bio: "Builds furniture from what others throw away." },
      { name: "Tomas", role: "Bicycles", photo: portrait(30), bio: "Has not met a hub gear he could not open." },
      { name: "Ilse", role: "Coordinator", photo: portrait(280), bio: "Knows where everything is.", links: [{ label: "Mail", href: "#" }] },
    ],
  } satisfies In<typeof S.PeopleConfig>,
  testimonial: {
    items: [
      { quote: "My chair is whole again, and now I know how.", name: "Marga", role: "Visitor", photo: portrait(160) },
      { quote: "The best place in the street on a Saturday.", name: "Younes", role: "Member", photo: portrait(330) },
    ],
  } satisfies In<typeof S.TestimonialConfig>,
  pricing: {
    plans: [
      { name: "Visitor", price: "Free", description: "Walk in and use the workshop.", features: ["Workbench and hand tools", "Help from volunteers"] },
      { name: "Member", price: "€ 4", period: "per month", description: "Borrow tools to take home.", features: ["Everything for visitors", "Borrow up to five tools", "Courses at half price"], buttonLabel: "Join", buttonUrl: "#", highlighted: true },
    ],
  } satisfies In<typeof S.PricingConfig>,
  // Without a player: a film or a recording would be a file.
  score: {
    title: "Three voices",
    score: `data:application/json,${encodeURIComponent(JSON.stringify(exampleScore()))}`,
    showVoices: false,
  } satisfies In<typeof S.ScoreConfig>,
} as const;

/**
 * Standard widgets without an example, and why: a catalogue says this instead
 * of drawing them. A widget belongs in exactly one of the two lists.
 */
export const standardWidgetsWithoutExample: Record<string, string> = {
  album: "Reads an online photo album, so it needs the network.",
  map: "Loads map tiles from OpenStreetMap in the visitor's browser.",
  video: "Embeds a video from YouTube or Vimeo, or needs a video file.",
  posts: "Lists the site's own pages.",
  template: "Merges fields from one of the site's content items.",
  list: "Follows the site's content graph.",
  embed: "Shows an external page in an iframe.",
  api: "Fetches a JSON endpoint, so it needs the network.",
  v3model: "Draws a V3 model, by Omnium or from pasted model code.",
  toc: "Links to the headings of the page it is on.",
  breadcrumb: "Follows the address of the page it is on.",
  audio: "Needs an audio file.",
  pdf: "Needs a PDF file.",
  file: "Needs a file to download.",
};
