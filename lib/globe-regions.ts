/**
 * Regions and popular countries for Globe Chat.
 * Centers are [latitude, longitude] used to aim the 3D globe.
 * Names are the editable defaults; `/edit` overrides them by copy key.
 */

export const GLOBE_REGIONS = [
  { id: "north-america", copyKey: "globe.region.northAmerica", name: "North America", center: [48, -100] },
  { id: "europe", copyKey: "globe.region.europe", name: "Europe", center: [51, 10] },
  { id: "latin-america", copyKey: "globe.region.latinAmerica", name: "Latin America", center: [-15, -62] },
  { id: "asia", copyKey: "globe.region.asia", name: "Asia", center: [28, 100] },
  { id: "middle-east", copyKey: "globe.region.middleEast", name: "Middle East", center: [28, 45] },
  { id: "africa", copyKey: "globe.region.africa", name: "Africa", center: [4, 20] },
  { id: "oceania", copyKey: "globe.region.oceania", name: "Oceania", center: [-25, 140] },
] as const;

export type GlobeRegionId = (typeof GLOBE_REGIONS)[number]["id"];
export type GlobeRegionCopyKey = (typeof GLOBE_REGIONS)[number]["copyKey"];

export const GLOBE_INTERESTS = [
  { id: "travel", copyKey: "globe.interest.travel", name: "Travel" },
  { id: "gym", copyKey: "globe.interest.gym", name: "Gym" },
  { id: "music", copyKey: "globe.interest.music", name: "Music" },
  { id: "movies", copyKey: "globe.interest.movies", name: "Movies" },
  { id: "food", copyKey: "globe.interest.food", name: "Food" },
  { id: "nightlife", copyKey: "globe.interest.nightlife", name: "Nightlife" },
  { id: "gaming", copyKey: "globe.interest.gaming", name: "Gaming" },
  { id: "coffee", copyKey: "globe.interest.coffee", name: "Coffee" },
  { id: "sports", copyKey: "globe.interest.sports", name: "Sports" },
  { id: "art", copyKey: "globe.interest.art", name: "Art" },
  { id: "crypto", copyKey: "globe.interest.crypto", name: "Crypto" },
  { id: "tech", copyKey: "globe.interest.tech", name: "Tech" },
  { id: "books", copyKey: "globe.interest.books", name: "Books" },
  { id: "outdoors", copyKey: "globe.interest.outdoors", name: "Outdoors" },
] as const;

export type GlobeInterestId = (typeof GLOBE_INTERESTS)[number]["id"];
export type GlobeInterestCopyKey = (typeof GLOBE_INTERESTS)[number]["copyKey"];

function country<const Iso extends string>(iso: Iso, name: string, region: GlobeRegionId, lat: number, lng: number) {
  return {
    iso,
    name,
    region,
    center: [lat, lng] as [number, number],
    copyKey: `globe.country.${iso}` as `globe.country.${Iso}`,
  };
}

export const GLOBE_COUNTRIES = [
  country("US", "United States", "north-america", 39.8, -98.6),
  country("CA", "Canada", "north-america", 56.1, -106.3),
  country("MX", "Mexico", "latin-america", 23.6, -102.5),
  country("BR", "Brazil", "latin-america", -14.2, -51.9),
  country("AR", "Argentina", "latin-america", -38.4, -63.6),
  country("CO", "Colombia", "latin-america", 4.6, -74.3),
  country("CL", "Chile", "latin-america", -35.7, -71.5),
  country("PE", "Peru", "latin-america", -9.2, -75.0),
  country("VE", "Venezuela", "latin-america", 6.4, -66.6),
  country("EC", "Ecuador", "latin-america", -1.8, -78.2),
  country("UY", "Uruguay", "latin-america", -32.5, -55.8),
  country("CR", "Costa Rica", "latin-america", 9.7, -83.8),
  country("DO", "Dominican Republic", "latin-america", 18.7, -70.2),
  country("GT", "Guatemala", "latin-america", 15.8, -90.2),
  country("GB", "United Kingdom", "europe", 54.0, -2.5),
  country("FR", "France", "europe", 46.2, 2.2),
  country("DE", "Germany", "europe", 51.2, 10.5),
  country("ES", "Spain", "europe", 40.5, -3.7),
  country("IT", "Italy", "europe", 41.9, 12.6),
  country("NL", "Netherlands", "europe", 52.1, 5.3),
  country("SE", "Sweden", "europe", 60.1, 18.6),
  country("PL", "Poland", "europe", 51.9, 19.1),
  country("IE", "Ireland", "europe", 53.1, -8.0),
  country("PT", "Portugal", "europe", 39.4, -8.2),
  country("BE", "Belgium", "europe", 50.5, 4.5),
  country("AT", "Austria", "europe", 47.5, 14.6),
  country("CH", "Switzerland", "europe", 46.8, 8.2),
  country("NO", "Norway", "europe", 60.5, 8.5),
  country("DK", "Denmark", "europe", 56.3, 9.5),
  country("FI", "Finland", "europe", 61.9, 25.7),
  country("GR", "Greece", "europe", 39.1, 21.8),
  country("CZ", "Czechia", "europe", 49.8, 15.5),
  country("RO", "Romania", "europe", 45.9, 24.9),
  country("HU", "Hungary", "europe", 47.2, 19.5),
  country("UA", "Ukraine", "europe", 48.4, 31.2),
  country("JP", "Japan", "asia", 36.2, 138.3),
  country("KR", "South Korea", "asia", 35.9, 127.8),
  country("IN", "India", "asia", 20.6, 78.9),
  country("PH", "Philippines", "asia", 12.9, 121.8),
  country("SG", "Singapore", "asia", 1.35, 103.8),
  country("CN", "China", "asia", 35.9, 104.2),
  country("TH", "Thailand", "asia", 15.9, 100.9),
  country("VN", "Vietnam", "asia", 14.1, 108.3),
  country("ID", "Indonesia", "asia", -0.8, 113.9),
  country("MY", "Malaysia", "asia", 4.2, 101.9),
  country("TW", "Taiwan", "asia", 23.7, 121.0),
  country("HK", "Hong Kong", "asia", 22.3, 114.2),
  country("PK", "Pakistan", "asia", 30.4, 69.3),
  country("BD", "Bangladesh", "asia", 23.7, 90.4),
  country("AE", "United Arab Emirates", "middle-east", 23.4, 53.8),
  country("SA", "Saudi Arabia", "middle-east", 23.9, 45.1),
  country("IL", "Israel", "middle-east", 31.0, 34.9),
  country("TR", "Turkey", "middle-east", 39.0, 35.2),
  country("QA", "Qatar", "middle-east", 25.3, 51.2),
  country("KW", "Kuwait", "middle-east", 29.3, 47.5),
  country("EG", "Egypt", "middle-east", 26.8, 30.8),
  country("JO", "Jordan", "middle-east", 30.6, 36.2),
  country("ZA", "South Africa", "africa", -30.6, 22.9),
  country("NG", "Nigeria", "africa", 9.1, 8.7),
  country("KE", "Kenya", "africa", 0.2, 37.9),
  country("GH", "Ghana", "africa", 7.9, -1.0),
  country("MA", "Morocco", "africa", 31.8, -7.1),
  country("TZ", "Tanzania", "africa", -6.4, 34.9),
  country("ET", "Ethiopia", "africa", 9.1, 40.5),
  country("AU", "Australia", "oceania", -25.3, 133.8),
  country("NZ", "New Zealand", "oceania", -40.9, 174.9),
] as const;

export type GlobeCountry = (typeof GLOBE_COUNTRIES)[number];
export type GlobeCountryIso = GlobeCountry["iso"];
export type GlobeCountryCopyKey = GlobeCountry["copyKey"];

const REGION_BY_ID = new Map(GLOBE_REGIONS.map((region) => [region.id, region]));
const COUNTRY_BY_ISO = new Map(GLOBE_COUNTRIES.map((item) => [item.iso, item]));

export function isGlobeRegion(value: string | null | undefined): value is GlobeRegionId {
  return Boolean(value && REGION_BY_ID.has(value as GlobeRegionId));
}

export function regionById(id: string | null | undefined) {
  if (!id || !isGlobeRegion(id)) return null;
  return REGION_BY_ID.get(id) ?? null;
}

export function countryByIso(iso: string | null | undefined) {
  if (!iso) return null;
  return COUNTRY_BY_ISO.get(iso.toUpperCase() as GlobeCountryIso) ?? null;
}

export function countriesInRegion(id: GlobeRegionId) {
  return GLOBE_COUNTRIES.filter((item) => item.region === id);
}

export function flagEmoji(iso: string) {
  const code = iso.toUpperCase();
  if (!/^[A-Z]{2}$/.test(code)) return "";
  return [...code].map((char) => String.fromCodePoint(127397 + char.charCodeAt(0))).join("");
}
