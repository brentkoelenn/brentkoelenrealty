import { Listing, ListingSearchParams, PropertyType, ListingStatus } from "./types";
import { ListingService } from "./listingService";
import { isFarmland, parseAcreage } from "./farmland";

// ============================================================================
// DDF LISTING SERVICE
// ----------------------------------------------------------------------------
// Talks to CREA's DDF® Web API — a RESO Data Dictionary–based OData API — to
// pull real MLS® listings for this site. This is automatically activated by
// lib/listings/listingService.ts once DDF_CLIENT_ID and DDF_CLIENT_SECRET
// are set as environment variables (Vercel: Project → Settings →
// Environment Variables). Never hard-code the actual username/password here
// or anywhere else in the codebase.
//
// Reference docs used to build this: https://ddfapi-docs.realtor.ca/
// ============================================================================

const TOKEN_URL = "https://identity.crea.ca/connect/token";
const API_BASE = "https://ddfapi.realtor.ca/odata/v1";

async function getAccessToken(): Promise<string> {
  const clientId = process.env.DDF_CLIENT_ID;
  const clientSecret = process.env.DDF_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("DDF_CLIENT_ID / DDF_CLIENT_SECRET environment variables are not set.");
  }

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
      scope: "DDFApi_Read",
    }),
    // Tokens are valid for 3600s (per CREA's docs) — cache just under that
    // so we're not requesting a new one on every single page view.
    next: { revalidate: 3000 },
  });

  if (!res.ok) {
    throw new Error(`DDF token request failed: ${res.status} ${await res.text()}`);
  }

  const data = await res.json();
  return data.access_token as string;
}

async function ddfFetch(path: string): Promise<{ value: DdfProperty[] } & Record<string, unknown>> {
  const token = await getAccessToken();
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    // Cache real listing data briefly so search/property pages stay fast and
    // we don't hammer CREA's API on every request. Pages also declare
    // `export const revalidate` so this data refreshes periodically.
    next: { revalidate: 300 },
  });

  if (!res.ok) {
    throw new Error(`DDF API request failed: ${res.status} ${await res.text()}`);
  }

  return res.json();
}

// ----------------------------------------------------------------------------
// Raw RESO/DDF Property record shape (only the fields we use). CREA's DDF
// Web API follows the RESO Data Dictionary standard — if the live payload
// uses slightly different field names than expected here, this is the only
// place that needs adjusting; nothing else on the site depends on DDF's
// actual field names.
// ----------------------------------------------------------------------------
interface DdfProperty {
  ListingKey?: string;
  ListingId?: string;
  ListingURL?: string;
  ListOfficeKey?: string;
  UnparsedAddress?: string;
  StreetNumber?: string;
  StreetName?: string;
  SubdivisionName?: string;
  City?: string;
  StateOrProvince?: string;
  PostalCode?: string;
  Latitude?: number;
  Longitude?: number;
  ListPrice?: number;
  LeaseAmount?: number;
  TotalActualRent?: number;
  StandardStatus?: string;
  PropertySubType?: string;
  BedroomsTotal?: number;
  BathroomsTotalInteger?: number;
  LivingArea?: number;
  LotSizeArea?: number;
  LotSizeUnits?: string;
  LotSizeDimensions?: string;
  Zoning?: string;
  ZoningDescription?: string;
  ParkingFeatures?: string[];
  Stories?: number;
  YearBuilt?: number;
  WaterfrontFeatures?: string[];
  WaterBodyName?: string;
  PublicRemarks?: string;
  Media?: { MediaURL: string }[];
  OriginalEntryTimestamp?: string;
  ModificationTimestamp?: string;
}

function mapProperty(p: DdfProperty): Listing {
  const media = Array.isArray(p.Media) ? p.Media.map((m) => m.MediaURL).filter(Boolean) : [];
  const id = String(p.ListingKey ?? p.ListingId ?? "");
  const price = Number(p.ListPrice ?? 0);
  const acreage = parseAcreage({
    area: p.LotSizeArea,
    units: p.LotSizeUnits,
    dimensions: p.LotSizeDimensions,
  });
  const garage = p.ParkingFeatures?.find((f) => /garage/i.test(f)) ?? null;
  const remarks = p.PublicRemarks ?? "";

  return {
    id,
    mlsNumber: String(p.ListingId ?? p.ListingKey ?? ""),
    isSample: false,
    address: p.UnparsedAddress || [p.StreetNumber, p.StreetName].filter(Boolean).join(" "),
    city: p.City ?? "",
    province: p.StateOrProvince ?? "ON",
    postalCode: p.PostalCode ?? "",
    latitude: Number(p.Latitude ?? 0),
    longitude: Number(p.Longitude ?? 0),
    price,
    status: mapStatus(p.StandardStatus),
    // The feed has no sale/lease field; a listing with no sale price is a rental.
    listingType: price > 0 ? "For Sale" : "For Lease",
    propertyType: mapPropertyType(p.PropertySubType),
    bedrooms: Number(p.BedroomsTotal ?? 0),
    bathrooms: Number(p.BathroomsTotalInteger ?? 0),
    squareFeet: p.LivingArea ? Number(p.LivingArea) : null,
    lotSize: p.LotSizeDimensions || (p.LotSizeArea ? `${p.LotSizeArea} ${p.LotSizeUnits ?? ""}`.trim() : null),
    acreage: acreage === null ? null : Math.round(acreage * 100) / 100,
    garage,
    storeys: p.Stories ? Number(p.Stories) : null,
    yearBuilt: p.YearBuilt ? Number(p.YearBuilt) : null,
    waterfront: isWaterfront(p),
    headline: remarks.slice(0, 160),
    description: remarks,
    featureGroups: [],
    rooms: [],
    photos: media.length > 0 ? media : [PLACEHOLDER_PHOTO],
    listingBrokerage: "", // looked up from ListOfficeKey on the property page
    listingAgent: "",
    listingUrl: p.ListingURL,
    listingDate: p.OriginalEntryTimestamp ?? p.ModificationTimestamp ?? new Date().toISOString(),
    modifiedDate: p.ModificationTimestamp ?? new Date().toISOString(),
  };
}

const PLACEHOLDER_PHOTO = "/images/placeholder-property.svg";

function isWaterfront(p: DdfProperty): boolean {
  return Boolean(p.WaterfrontFeatures?.length || p.WaterBodyName);
}

function mapStatus(status?: string): ListingStatus {
  switch (status) {
    case "Closed":
    case "Sold":
      return "Sold";
    case "Pending":
    case "Conditional":
      return "Pending";
    case "Coming Soon":
      return "Coming Soon";
    case "Active":
    default:
      return "Active";
  }
}

function mapPropertyType(subType?: string): PropertyType {
  const t = (subType ?? "").toLowerCase();
  if (t.includes("hobby")) return "Hobby Farm";
  if (t.includes("farm") || t.includes("agricult")) return "Farm";
  if (t.includes("vacant") || t.includes("land")) return "Vacant Land";
  if (/office|retail|industrial|business|commercial|hospitality|parking|institutional/.test(t)) return "Commercial";
  if (t.includes("condo")) return "Condo";
  if (t.includes("town")) return "Townhouse";
  if (t.includes("cottage") || t.includes("recreation")) return "Cottage";
  if (t.includes("multi") || t.includes("invest")) return "Investment";
  return "Detached";
}

function escapeOData(value: string): string {
  return value.replace(/'/g, "''");
}

// ----------------------------------------------------------------------------
// Brent's DDF access is national in scope (per CREA's National Shared Pool),
// so an unfiltered query returns listings from anywhere in Canada. This site
// is specifically about Grey Bruce / Bruce County, so every listing query
// below is restricted to this list of local municipalities. Expand this list
// if Brent starts serving additional towns/townships.
// ----------------------------------------------------------------------------
const GREY_BRUCE_CITIES = [
  "Hanover",
  "Walkerton",
  "Owen Sound",
  "Chesley",
  "Kincardine",
  "Port Elgin",
  "Southampton",
  "Sauble Beach",
  "Saugeen Shores",
  "South Bruce Peninsula",
  "Grey Highlands",
  "West Grey",
  "Georgian Bluffs",
  "Arran-Elderslie",
  "Brockton",
  "Huron-Kinloss",
  "Northern Bruce Peninsula",
  "Meaford",
  "Wiarton",
  "Tobermory",
  "Markdale",
  "Durham",
  "Dundalk",
  "Southgate",
  "South Bruce",
  "Paisley",
  "Tara",
  "Chatsworth",
  "Neustadt",
  "Ripley",
  "Lucknow",
  "Teeswater",
];

function buildRegionFilter(): string {
  // A long chain of "City eq 'X' or City eq 'Y' or ..." is too complex for
  // CREA's DDF API (it enforces a $filter "node count" limit of 100, which a
  // 30-town OR-chain blows past, returning a 400 error). The OData `in`
  // operator expresses the same "one of these towns" condition far more
  // compactly and stays well under that limit.
  const list = GREY_BRUCE_CITIES.map((city) => `'${escapeOData(city)}'`).join(",");
  return `City in (${list})`;
}

// Many listings are filed under the municipality rather than the town, so a
// search for the town alone misses most of them.
const TOWN_MUNICIPALITY: Record<string, string> = {
  walkerton: "Brockton",
  chesley: "Arran-Elderslie",
  paisley: "Arran-Elderslie",
  tara: "Arran-Elderslie",
  durham: "West Grey",
  neustadt: "West Grey",
  ayton: "West Grey",
  "port elgin": "Saugeen Shores",
  southampton: "Saugeen Shores",
  "sauble beach": "South Bruce Peninsula",
  wiarton: "South Bruce Peninsula",
  tobermory: "Northern Bruce Peninsula",
  markdale: "Grey Highlands",
  flesherton: "Grey Highlands",
  dundalk: "Southgate",
  mildmay: "South Bruce",
  teeswater: "South Bruce",
  ripley: "Huron-Kinloss",
  lucknow: "Huron-Kinloss",
};

const PAGE_SIZE = 100; // the feed's maximum
const MAX_RESULTS = 100;

async function fetchProperties(filter: string, pages = 1): Promise<DdfProperty[]> {
  const path = (skip: number) =>
    `/Property?$filter=${encodeURIComponent(filter)}&$top=${PAGE_SIZE}&$skip=${skip}&$orderby=${encodeURIComponent("ModificationTimestamp desc,ListingKey")}`;
  const all: DdfProperty[] = [];
  const seen = new Set<string>();
  for (let page = 0; page < pages; page++) {
    const { value = [] } = await ddfFetch(path(page * PAGE_SIZE));
    for (const p of value) {
      const key = String(p.ListingKey ?? p.ListingId);
      if (!seen.has(key)) {
        seen.add(key);
        all.push(p);
      }
    }
    if (value.length < PAGE_SIZE) break;
  }
  return all;
}

// Narrowing in the feed is fastest. If it rejects the narrower filter, scan the
// broader one instead; callers always re-check the results themselves.
async function fetchNarrowed(base: string, narrow: string, pages: number): Promise<DdfProperty[]> {
  try {
    return await fetchProperties(`${base} and ${narrow}`, pages);
  } catch (err) {
    console.error(`[ddf] filter "${narrow}" failed, scanning instead:`, err);
    return fetchProperties(base, 15);
  }
}

function mentions(p: DdfProperty, text: string): boolean {
  const squash = (v: string) => v.toLowerCase().replace(/\s+/g, " ").trim();
  const needle = squash(text);
  const fields = [p.City, p.UnparsedAddress, p.SubdivisionName, p.PublicRemarks].map((v) => squash(v ?? ""));
  const postal = (p.PostalCode ?? "").toLowerCase().replace(/\s/g, "");
  return fields.some((v) => v.includes(needle)) || (postal !== "" && postal.startsWith(needle.replace(/\s/g, "")));
}

/** The feed's own number, which CREA needs with every reported listing view. */
export async function getDestinationId(): Promise<number | null> {
  try {
    const { value } = (await ddfFetch("/Destination")) as unknown as { value?: { DestinationId?: number }[] };
    // With more than one there is no telling which feed this site is, so report nothing.
    if (value?.length === 1 && value[0].DestinationId) return value[0].DestinationId;
    console.error("[ddf] could not tell which destination this site is:", value?.length ?? 0, "found");
  } catch (err) {
    console.error("[ddf] destination lookup failed:", err);
  }
  return null;
}

async function getAllListings(): Promise<Listing[]> {
  return (await fetchProperties(buildRegionFilter())).map(mapProperty);
}

async function getListingById(id: string): Promise<Listing | null> {
  try {
    const data = await ddfFetch(`/Property?$filter=${encodeURIComponent(`ListingKey eq '${escapeOData(id)}'`)}`);
    const record = data.value?.[0];
    if (!record) return null;
    return { ...mapProperty(record), listingBrokerage: await getOfficeName(record.ListOfficeKey) };
  } catch {
    return null;
  }
}

async function getOfficeName(officeKey?: string): Promise<string> {
  if (!officeKey) return "";
  try {
    const data = await ddfFetch(`/Office?$filter=${encodeURIComponent(`OfficeKey eq '${escapeOData(officeKey)}'`)}`);
    return String((data.value?.[0] as { OfficeName?: string } | undefined)?.OfficeName ?? "");
  } catch (err) {
    console.error("[ddf] office lookup failed:", err);
    return "";
  }
}

// Homes for sale only: no rentals, commercial space or vacant land.
async function getFeaturedListings(count = 6): Promise<Listing[]> {
  const records = await fetchProperties(`${buildRegionFilter()} and ListPrice ge 50000`);
  return records
    .map(mapProperty)
    .filter((l) => !["Commercial", "Vacant Land"].includes(l.propertyType) && l.photos[0] !== PLACEHOLDER_PHOTO)
    .slice(0, count);
}

async function getFarmListings(): Promise<Listing[]> {
  const base = buildRegionFilter();
  const [farms, land] = await Promise.all([
    fetchNarrowed(base, "PropertySubType eq 'Agriculture'", 5),
    fetchNarrowed(base, "PropertySubType eq 'Vacant Land'", 10),
  ]);
  const unique = new Map([...farms, ...land].map((p) => [String(p.ListingKey), p]));
  return [...unique.values()]
    .map((p) => {
      const listing = mapProperty(p);
      // Rural listings often give the acreage only in the description.
      const acreage = listing.acreage ?? parseAcreage({ remarks: p.PublicRemarks });
      const keep =
        listing.price > 0 &&
        isFarmland({
          propertyType: listing.propertyType,
          acreage,
          zoning: `${p.Zoning ?? ""} ${p.ZoningDescription ?? ""}`,
          remarks: p.PublicRemarks,
        });
      return keep ? { ...listing, acreage } : null;
    })
    .filter((l): l is NonNullable<typeof l> => l !== null)
    .sort((a, b) => (b.acreage ?? 0) - (a.acreage ?? 0));
}

const SUBTYPE_FILTERS: Partial<Record<string, string>> = {
  Farm: "PropertySubType eq 'Agriculture'",
  "Vacant Land": "PropertySubType eq 'Vacant Land'",
};

async function searchListings(params: ListingSearchParams): Promise<Listing[]> {
  const clauses = [buildRegionFilter()];
  if (params.minPrice !== undefined) clauses.push(`ListPrice ge ${params.minPrice}`);
  if (params.maxPrice !== undefined) clauses.push(`ListPrice le ${params.maxPrice}`);
  if (params.bedrooms !== undefined) clauses.push(`BedroomsTotal ge ${params.bedrooms}`);
  if (params.bathrooms !== undefined) clauses.push(`BathroomsTotalInteger ge ${params.bathrooms}`);

  const type = params.propertyType && params.propertyType !== "Any" ? params.propertyType : undefined;
  const waterfront = params.waterfrontOnly || type === "Waterfront";
  const location = params.location?.trim();

  const narrow: string[] = [];
  if (type && SUBTYPE_FILTERS[type]) narrow.push(SUBTYPE_FILTERS[type]!);
  if (waterfront) narrow.push("WaterfrontFeatures/any()");
  if (location) {
    const municipality = TOWN_MUNICIPALITY[location.toLowerCase()];
    const isTown = GREY_BRUCE_CITIES.some((c) => c.toLowerCase() === location.toLowerCase());
    if (municipality) {
      const town = GREY_BRUCE_CITIES.find((c) => c.toLowerCase() === location.toLowerCase());
      narrow.push(`City in (${[town, municipality].filter(Boolean).map((c) => `'${escapeOData(c!)}'`).join(",")})`);
    } else if (isTown) {
      narrow.push(`contains(City,'${escapeOData(GREY_BRUCE_CITIES.find((c) => c.toLowerCase() === location.toLowerCase())!)}')`);
    }
  }

  const checkedHere =
    type || waterfront || location || params.garageOnly || params.minAcreage !== undefined ||
    params.minSquareFeet !== undefined || params.minStoreys !== undefined ||
    (params.listingType && params.listingType !== "Any");

  const base = clauses.join(" and ");
  const pages = checkedHere ? 10 : 1;
  const records = narrow.length
    ? await fetchNarrowed(base, narrow.join(" and "), pages)
    : await fetchProperties(base, pages);

  const results = records
    .filter((p) => !location || mentions(p, location))
    .map(mapProperty)
    .filter((l) => {
      if (waterfront && !l.waterfront) return false;
      if (type && type !== "Waterfront" && l.propertyType !== type) return false;
      if (params.listingType && params.listingType !== "Any" && l.listingType !== params.listingType) return false;
      if (params.minSquareFeet !== undefined && (l.squareFeet ?? 0) < params.minSquareFeet) return false;
      if (params.minAcreage !== undefined && (l.acreage ?? 0) < params.minAcreage) return false;
      if (params.minStoreys !== undefined && (l.storeys ?? 0) < params.minStoreys) return false;
      if (params.garageOnly && !l.garage) return false;
      return true;
    });

  switch (params.sortBy) {
    case "price-asc":
      results.sort((a, b) => a.price - b.price);
      break;
    case "price-desc":
      results.sort((a, b) => b.price - a.price);
      break;
    case "newest":
      results.sort((a, b) => (a.listingDate < b.listingDate ? 1 : -1));
      break;
  }

  return results.slice(0, MAX_RESULTS);
}

export const ddfListingService: ListingService = {
  getAllListings,
  getListingById,
  searchListings,
  getFeaturedListings,
  getFarmListings,
};
