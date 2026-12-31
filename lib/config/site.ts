// ============================================================================
// SITE CONFIGURATION
// ----------------------------------------------------------------------------
// Central place for brand info, navigation, and contact details.
// ============================================================================

export const siteConfig = {
  agentName: "Brent Koelen",
  agentTitle: "REALTOR®",
  brokerage: "eXp Realty",
  team: "The Kirstine-Ellis Group",
  region: "Grey Bruce / Bruce County, Ontario",
  siteName: "Brent Koelen Real Estate",
  // Netlify sets URL to the site's main address (the custom domain once added).
  siteUrl: process.env.URL ?? "https://brentkoelenrealty-gl3c.vercel.app",

  // Paste the YouTube video ID here to fill the video spot on the home and About pages,
  // e.g. for https://youtu.be/abc123XYZ use "abc123XYZ".
  introVideoId: "" as string,

  contact: {
    phone: "519-270-1626",
    phoneHref: "tel:+15192701626",
    email: "brent@kirstineellis.ca",
    emailHref: "mailto:brent@kirstineellis.ca",
    instagram: "https://www.instagram.com/brent_koelen/",
    facebook: "https://www.facebook.com/brent.koelen/",
    // Brent does not want a brokerage office address listed on the site.
    officeAddress: null as string | null,
  },

  disclosures: {
    // Paste the exact wording from eXp Realty here. Nothing shows while empty.
    brokerage: "" as string,
    trademark:
      "REALTOR® is a registered trademark of REALTOR® Canada Inc., licensed to CREA. Used under license.",
    mlsDisclaimer:
      "The trademarks MLS®, Multiple Listing Service® and the associated logos are owned by CREA and identify the quality of services provided by real estate professionals who are members of CREA.",
  },
} as const;

export type NavLink = {
  label: string;
  href: string;
};

export const primaryNavLinks: NavLink[] = [
  { label: "Buy", href: "/buyers" },
  { label: "Sell", href: "/home-value" },
  { label: "Search Homes", href: "/search" },
  { label: "Farms & Farmland", href: "/farms" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

// Suggestions in the search box.
export const searchTowns = [
  "Hanover",
  "Walkerton",
  "Chesley",
  "Durham",
  "Owen Sound",
  "Kincardine",
  "Port Elgin",
  "Southampton",
  "Sauble Beach",
  "Markdale",
  "Meaford",
] as const;
