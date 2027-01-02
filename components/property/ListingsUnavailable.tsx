import { siteConfig } from "@/lib/config/site";

// Shown when the listing feed can't be reached, so it never looks like there
// are simply no homes for sale.
export default function ListingsUnavailable({ problem }: { problem: string }) {
  return (
    <div className="mt-12 rounded-sm border border-line bg-panel px-6 py-16 text-center">
      <p className="text-lg font-medium text-snow">Listings can&apos;t be loaded right now.</p>
      <p className="mt-2 text-ash">
        Please try again in a few minutes, or call me at{" "}
        <a href={siteConfig.contact.phoneHref} className="whitespace-nowrap font-semibold text-snow underline underline-offset-4">{siteConfig.contact.phone}</a>.
      </p>
      <p className="mt-4 text-xs text-ash">Reference: {problem}</p>
    </div>
  );
}
