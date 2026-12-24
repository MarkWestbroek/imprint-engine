import { z } from "zod";

/**
 * A postal address that fits every country: a country (ISO 3166-1 alpha-2),
 * two free lines, a postal code and a town. The same shape as the BRP's
 * foreign address, with code and town apart because nearly every country has
 * them; a country without postal codes leaves that one empty. Country names
 * are not kept here: the runtime knows them in every language
 * (`Intl.DisplayNames`), so only the code is stored.
 */
export type PostalAddress = { line1: string; line2: string; postalCode: string; city: string; country: string };

export const emptyAddress: PostalAddress = { line1: "", line2: "", postalCode: "", city: "", country: "" };

/** ISO 3166-1 alpha-2, plus XK (Kosovo: user-assigned, in general use). */
export const COUNTRY_CODES: readonly string[] = (
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ " +
  "CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR " +
  "GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP " +
  "KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ " +
  "NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW " +
  "SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ " +
  "UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW"
).split(" ");

const codes = new Set(COUNTRY_CODES);
export const isCountryCode = (value: unknown): value is string => typeof value === "string" && codes.has(value);

export const postalAddressSchema = z.object({
  line1: z.string().max(200).default(""),
  line2: z.string().max(200).default(""),
  postalCode: z.string().max(20).default(""),
  city: z.string().max(120).default(""),
  country: z.string().refine((v) => v === "" || isCountryCode(v), "an ISO 3166-1 alpha-2 country code").default(""),
});

/** The country's name in the reader's language; anything that is not a code comes back as it is. */
export function countryName(code: string, locale: string): string {
  if (!isCountryCode(code)) return code;
  for (const lang of [locale, "en"]) {
    try {
      return new Intl.DisplayNames([lang, "en"], { type: "region" }).of(code) ?? code;
    } catch {
      // Not a language the runtime knows: try English.
    }
  }
  return code;
}

/** Every country by name in `locale`; `preferred` first, in the order given. */
export function countryOptions(locale: string, preferred: readonly string[] = []): { code: string; name: string }[] {
  const first = preferred.filter(isCountryCode);
  const named = (code: string) => ({ code, name: countryName(code, locale) });
  let compare: (a: string, b: string) => number;
  try {
    compare = new Intl.Collator([locale, "en"]).compare;
  } catch {
    compare = (a, b) => a.localeCompare(b);
  }
  const rest = COUNTRY_CODES.filter((c) => !first.includes(c))
    .map(named)
    .sort((a, b) => compare(a.name, b.name));
  return [...first.map(named), ...rest];
}

/** The address as lines for a label or a list: empty parts fall away. */
export function formatAddress(address: Partial<PostalAddress>, locale: string): string[] {
  const town = [address.postalCode, address.city].map((s) => (s ?? "").trim()).filter(Boolean).join(" ");
  return [address.line1?.trim(), address.line2?.trim(), town, address.country ? countryName(address.country, locale) : ""].filter((s): s is string => Boolean(s));
}

/** Where the house number comes before the street. */
const NUMBER_FIRST = new Set(["US", "CA", "GB", "IE", "FR", "AU", "NZ", "LU"]);

/** What OpenStreetMap's Nominatim gives with `addressdetails=1`. */
export type OsmAddress = Partial<Record<"road" | "pedestrian" | "footway" | "square" | "place" | "locality" | "house_number" | "postcode" | "city" | "town" | "village" | "hamlet" | "municipality" | "suburb" | "country_code", string>>;

/** The parts of a found address, for a form to fill in; what was not found stays empty. */
export function addressFromOsm(found: OsmAddress | undefined): PostalAddress {
  if (!found) return { ...emptyAddress };
  const country = (found.country_code ?? "").toUpperCase();
  // A square or a named spot stands in for the street; a number without any of them says nothing.
  const street = found.road ?? found.pedestrian ?? found.footway ?? found.square ?? found.place ?? found.locality ?? "";
  const number = street ? (found.house_number ?? "") : "";
  const line1 = (NUMBER_FIRST.has(country) ? [number, street] : [street, number]).filter(Boolean).join(" ");
  return {
    line1: line1.slice(0, 200),
    line2: "",
    postalCode: (found.postcode ?? "").slice(0, 20),
    city: (found.city ?? found.town ?? found.village ?? found.hamlet ?? found.municipality ?? "").slice(0, 120),
    country: isCountryCode(country) ? country : "",
  };
}
