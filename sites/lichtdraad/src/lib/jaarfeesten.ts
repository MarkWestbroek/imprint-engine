/**
 * The feasts and seasons of the year, as a Waldorf school keeps them. A song belongs to
 * one; that decides only its place in the lists. It has nothing to do with the
 * validity of content (the store's `validFrom`): every song can be seen all year.
 */

type Dag = { maand: number; dag: number };
type Feest = {
  naam: string;
  /** The last day of the feast in this year: from the day after, the next one comes first. */
  laatste: (jaar: number) => Dag;
};

const vast = (dag: number, maand: number) => () => ({ dag, maand });
/** `dagen` after Easter Sunday (negative: before it). */
const naPasen = (dagen: number) => (jaar: number) => {
  const d = new Date(eersteDagVanPasen(jaar) + dagen * DAG);
  return { maand: d.getUTCMonth() + 1, dag: d.getUTCDate() };
};

const DAG = 86_400_000;

/** Easter Sunday in the Gregorian calendar (Meeus/Jones/Butcher), as UTC milliseconds. */
export function eersteDagVanPasen(jaar: number): number {
  const a = jaar % 19;
  const b = Math.floor(jaar / 100);
  const c = jaar % 100;
  const d = Math.floor(b / 4);
  const g = Math.floor((8 * b + 13) / 25);
  const h = (19 * a + b - d - g + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return Date.UTC(jaar, Math.floor(n / 31) - 1, (n % 31) + 1);
}

/** The year as doehoek.nl orders its songs ("het hele jaar rond"), with the first of May added. */
export const JAARFEESTEN = {
  "oud-en-nieuw": { naam: "Oud en Nieuw", laatste: vast(1, 1) },
  driekoningen: { naam: "Driekoningen", laatste: vast(6, 1) },
  "maria-lichtmis": { naam: "Maria-Lichtmis", laatste: vast(2, 2) },
  carnaval: { naam: "Carnaval", laatste: naPasen(-47) },
  winter: { naam: "Winter", laatste: vast(20, 3) },
  palmpasen: { naam: "Palmpasenweek", laatste: naPasen(-1) },
  pasen: { naam: "Pasen", laatste: naPasen(1) },
  "sint-joris": { naam: "Sint-Joris", laatste: vast(23, 4) },
  meifeest: { naam: "Meifeest", laatste: vast(1, 5) },
  hemelvaart: { naam: "Hemelvaart", laatste: naPasen(39) },
  pinksteren: { naam: "Pinksteren", laatste: naPasen(50) },
  lente: { naam: "Lente", laatste: vast(20, 6) },
  "sint-jan": { naam: "Sint-Jan", laatste: vast(24, 6) },
  zomer: { naam: "Zomer", laatste: vast(31, 8) },
  michael: { naam: "Michaël", laatste: vast(29, 9) },
  "sint-maarten": { naam: "Sint-Maarten", laatste: vast(11, 11) },
  herfst: { naam: "Nazomer en herfst", laatste: vast(30, 11) },
  sinterklaas: { naam: "Sinterklaas", laatste: vast(5, 12) },
  advent: { naam: "Advent", laatste: vast(24, 12) },
  // Up to the day before Epiphany.
  kerstmis: { naam: "Kersttijd", laatste: vast(5, 1) },
} satisfies Record<string, Feest>;

export type Jaarfeest = keyof typeof JAARFEESTEN;
export const jaarfeestSleutels = Object.keys(JAARFEESTEN) as [Jaarfeest, ...Jaarfeest[]];

/** The calendar day in the Netherlands, as UTC midnight. */
function vandaag(nu: Date): number {
  const delen = new Intl.DateTimeFormat("en", { timeZone: "Europe/Amsterdam", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(nu);
  const deel = (type: string) => Number(delen.find((d) => d.type === type)!.value);
  return Date.UTC(deel("year"), deel("month") - 1, deel("day"));
}

/** Days until the feast is over; 0 on its last day. */
export function dagenTot(feest: Jaarfeest, nu: Date): number {
  const start = vandaag(nu);
  const jaar = new Date(start).getUTCFullYear();
  const einde = (j: number) => {
    const { maand, dag } = JAARFEESTEN[feest].laatste(j);
    return Date.UTC(j, maand - 1, dag);
  };
  const dit = einde(jaar);
  return ((dit >= start ? dit : einde(jaar + 1)) - start) / DAG;
}

/** The feast of now or the next one first, then on through the year; without a feast last, in the order given. */
export function opKalender<T extends { jaarfeest?: Jaarfeest }>(items: T[], nu: Date): T[] {
  const afstand = (item: T) => (item.jaarfeest ? dagenTot(item.jaarfeest, nu) : Number.MAX_SAFE_INTEGER);
  return [...items].sort((a, b) => afstand(a) - afstand(b));
}
