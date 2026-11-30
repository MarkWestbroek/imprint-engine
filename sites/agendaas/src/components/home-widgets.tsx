import { ICONS, type IconName } from "@/components/icons";

/**
 * The home page of agendaas.nl as three widgets of the site's own
 * (design AGENDAAS-DESIGN, marketing/agendaas): the hero with the tangle that
 * becomes one line and a dot, the three steps on a full-width band, and the
 * privacy section. Texts come from the config (editable in the studio), the
 * form from globals.css (`ag-*`).
 */

export type DaasHeroProps = {
  eyebrow?: string;
  title: string;
  lead?: string;
  primaryLabel?: string;
  primaryUrl?: string;
  secondaryLabel?: string;
  secondaryUrl?: string;
};

/** Many lines become one, ending in the chosen moment: "daas" made clear. Colours from the tokens. */
function Tangle() {
  return (
    <svg viewBox="0 0 480 340" role="img" aria-label="Een kluwen van lijnen loopt samen tot één rechte lijn die eindigt in één gekozen moment.">
      <g fill="none" strokeWidth="3" strokeLinecap="round">
        <path className="ag-tangle-b" d="M20 60 C 120 0, 90 210, 170 130 S 250 40, 290 190" />
        <path className="ag-tangle" d="M20 140 C 80 260, 150 40, 190 160 C 215 235, 120 230, 160 175 S 260 230, 290 190" />
        <path className="ag-tangle-b" d="M20 230 C 110 300, 100 110, 165 195 S 230 105, 290 190" />
        <path className="ag-tangle" d="M20 300 C 60 200, 175 330, 215 250 S 265 200, 290 190" />
        <path className="ag-tangle" d="M110 40 C 140 120, 60 150, 120 200 C 170 240, 230 150, 290 190" />
        <path className="ag-clear" d="M290 190 H 392" strokeWidth="5" />
      </g>
      <circle className="ag-spot" cx="410" cy="190" r="26" opacity=".35" />
      <circle className="ag-spot" cx="410" cy="190" r="13" />
      <g transform="translate(318 92)">
        <rect className="ag-card-bg" width="150" height="60" rx="10" strokeWidth="1.5" />
        <text x="14" y="25" fontSize="15" fontWeight="700">
          di 8 dec · 10:00
        </text>
        <text x="14" y="45" fontSize="13" className="ag-t-muted">
          alle 5 kunnen
        </text>
      </g>
    </svg>
  );
}

export function DaasHero({ eyebrow, title, lead, primaryLabel, primaryUrl, secondaryLabel, secondaryUrl }: DaasHeroProps) {
  return (
    <section className="ag-hero">
      <div>
        {eyebrow && (
          <p className="ag-eyebrow">
            {ICONS.shield} {eyebrow}
          </p>
        )}
        <h1>{title}</h1>
        {lead && <p className="ag-lead">{lead}</p>}
        <div className="ag-ctas">
          {primaryLabel && primaryUrl && (
            <a className="ag-btn ag-btn-lg" href={primaryUrl}>
              {primaryLabel} {ICONS.arrow}
            </a>
          )}
          {secondaryLabel && secondaryUrl && (
            <a className="ag-btn ag-btn-lg ag-btn-secondary" href={secondaryUrl}>
              {secondaryLabel}
            </a>
          )}
        </div>
      </div>
      <div className="ag-art">
        <Tangle />
      </div>
    </section>
  );
}

export type DaasStappenProps = { title: string; anchor?: string; items: { title: string; text?: string }[] };

export function DaasStappen({ title, anchor, items }: DaasStappenProps) {
  return (
    <section className="ag-band ag-band-alt" id={anchor || undefined} aria-labelledby={anchor ? `${anchor}-kop` : undefined}>
      <h2 id={anchor ? `${anchor}-kop` : undefined}>{title}</h2>
      <ol className="ag-steps">
        {items.map((s) => (
          <li key={s.title}>
            <h3>{s.title}</h3>
            {s.text && <p>{s.text}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
}

export type DaasPrivacyProps = {
  eyebrow?: string;
  title: string;
  items: { icon: IconName; title: string; text?: string }[];
  /** An example of a participant link, the part after the # marked. */
  linkLabel?: string;
  linkBase?: string;
  linkCode?: string;
  linkHint?: string;
  soonTitle?: string;
  soonText?: string;
};

export function DaasPrivacy({ eyebrow, title, items, linkLabel, linkBase, linkCode, linkHint, soonTitle, soonText }: DaasPrivacyProps) {
  return (
    <section className="ag-band" aria-label={title}>
      {eyebrow && (
        <p className="ag-eyebrow">
          {ICONS.shield} {eyebrow}
        </p>
      )}
      <h2>{title}</h2>
      <div className="ag-priv">
        {items.map((it) => (
          <div key={it.title}>
            {ICONS[it.icon]}
            <h3>{it.title}</h3>
            {it.text && <p>{it.text}</p>}
          </div>
        ))}
      </div>
      {(linkBase || soonTitle) && (
        <div className="ag-split">
          {linkBase ? (
            <div className="ag-stack">
              {linkLabel && <p className="ag-label">{linkLabel}</p>}
              <p className="ag-code">
                {linkBase}
                {linkCode && <mark>#{linkCode}</mark>}
              </p>
              {linkHint && <p className="ag-hint">{linkHint}</p>}
            </div>
          ) : (
            <div />
          )}
          {soonTitle && (
            <div className="ag-deluxe ag-stack">
              <p className="ag-eyebrow" style={{ margin: 0 }}>
                {ICONS.calendar} Binnenkort
              </p>
              <h3>{soonTitle}</h3>
              {soonText && <p className="ag-muted">{soonText}</p>}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
