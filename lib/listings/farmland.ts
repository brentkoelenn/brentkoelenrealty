// Decides what counts as a farm or farmland for the Farms page.
// Farms (feed type "Agriculture") always count. Vacant land counts only when
// it is at least MIN_FARMLAND_ACRES and is zoned or described as farmland, so
// building lots and development parcels stay out.

export const MIN_FARMLAND_ACRES = 10;

const FARM_WORDS =
  /\b(workable|tillable|arable|systematically tiled|tile drained|farm ?land|cash crops?|crop ?land|pasture|hay (field|land)|used as hay|(land|fields?) (is |are )?(currently )?(rented|leased) to (a )?(local )?farmer|agricultural)\b/i;
const FARM_ZONING = /agri|\bA-?[1-3]\b/i;
const NOT_FARMLAND = /\b(building lots?|estate lots?|subdivision|draft plan|development (lot|site|opportunity|property|parcel))\b/i;

const SQFT_PER_ACRE = 43560;
const ACRES_PER_HECTARE = 2.47105;
const SQFT_PER_SQM = 10.7639;

const num = (s: string) => Number(s.replace(/,/g, ""));

export function parseAcreage(input: {
  area?: number | null;
  units?: string | null;
  dimensions?: string | null;
  remarks?: string | null;
}): number | null {
  const { area, units, dimensions, remarks } = input;

  if (area && area > 0) {
    const u = (units ?? "").toLowerCase();
    if (u.includes("acre")) return area;
    if (u.includes("hectare")) return area * ACRES_PER_HECTARE;
    if (/square f|sq\.? ?f/.test(u)) return area / SQFT_PER_ACRE;
    if (/square m|sq\.? ?m/.test(u)) return (area * SQFT_PER_SQM) / SQFT_PER_ACRE;
  }

  if (dimensions) {
    const acres = dimensions.match(/([\d,]*\.?\d+)\s*(?:ac\b|acres?)/i);
    if (acres) return num(acres[1]);
    const sides = dimensions.match(/([\d,]*\.?\d+)\s*(?:ft|feet|')?\s*x\s*([\d,]*\.?\d+)\s*(ft|feet|'|m\b|metres?|meters?)?/i);
    if (sides) {
      const sq = num(sides[1]) * num(sides[2]);
      const metric = /^m/i.test(sides[3] ?? "");
      if (sq > 0) return (metric ? sq * SQFT_PER_SQM : sq) / SQFT_PER_ACRE;
    }
  }

  // Descriptions often give total and workable acres; the total is the largest.
  const mentions = [...(remarks ?? "").matchAll(/([\d,]*\.?\d+)\s*(?:\+\s*)?(?:\+?\/-\s*)?[- ]?acres?\b/gi)]
    .map((m) => num(m[1]))
    .filter((n) => n > 0 && n < 5000);
  return mentions.length ? Math.max(...mentions) : null;
}

export function isFarmland(input: {
  propertyType: string;
  acreage: number | null;
  zoning?: string | null;
  remarks?: string | null;
}): boolean {
  if (input.propertyType === "Farm" || input.propertyType === "Hobby Farm") return true;
  if (input.propertyType !== "Vacant Land") return false;
  if (!input.acreage || input.acreage < MIN_FARMLAND_ACRES) return false;
  const remarks = input.remarks ?? "";
  if (NOT_FARMLAND.test(remarks)) return false;
  return FARM_WORDS.test(remarks) || FARM_ZONING.test(input.zoning ?? "");
}
