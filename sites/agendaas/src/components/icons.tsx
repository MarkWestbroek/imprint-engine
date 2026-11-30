/**
 * The line icons of the Agendaas design (marketing/agendaas), as React. All
 * decorative (`aria-hidden`): the text next to them says what they mean.
 */
const props = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export const ICONS = {
  shield: (
    <svg {...props}>
      <path d="M12 3l7.5 3v5.5c0 4.5-3.2 8.2-7.5 9.5-4.3-1.3-7.5-5-7.5-9.5V6z" />
      <path d="M8.8 12.2l2.2 2.2 4.4-4.6" />
    </svg>
  ),
  hash: (
    <svg {...props}>
      <path d="M5 9h15M4 15h15M10 4L8 20M16 4l-2 16" />
    </svg>
  ),
  timer: (
    <svg {...props}>
      <circle cx="12" cy="13" r="7.5" />
      <path d="M12 9v4.5M9.5 2.5h5" />
    </svg>
  ),
  "eye-off": (
    <svg {...props}>
      <path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 8.5 4.5 9.5 6a16 16 0 0 1-2.9 3.4M6.4 7.6C4.4 9 3 10.9 2.5 12c1 1.5 4.5 6 9.5 6 1.5 0 2.9-.4 4.1-1" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </svg>
  ),
  "no-ads": (
    <svg {...props}>
      <rect x="3.5" y="5" width="17" height="14" rx="2" />
      <path d="M4 4l16 16" />
    </svg>
  ),
  calendar: (
    <svg {...props}>
      <rect x="3.5" y="5" width="17" height="15" rx="2" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </svg>
  ),
  arrow: (
    <svg {...props}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  ),
} as const;

export type IconName = keyof typeof ICONS;
export const ICON_NAMES = Object.keys(ICONS) as [IconName, ...IconName[]];
