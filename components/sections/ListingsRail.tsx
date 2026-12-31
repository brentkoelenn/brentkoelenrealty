import { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { listingService, isUsingSampleData } from "@/lib/listings/listingService";
import { safeListingCall } from "@/lib/listings/safeFetch";
import PropertyCard from "@/components/property/PropertyCard";
import Container from "@/components/ui/Container";
import ScrollProgress from "@/components/motion/ScrollProgress";

// On large screens the row is pinned and slides sideways as you scroll down.
// On phones, and with reduced motion, it is an ordinary swipeable row.
export default async function ListingsRail() {
  const listings = await safeListingCall(() => listingService.getFeaturedListings(8), []);
  if (listings.length === 0) return null;

  return (
    <ScrollProgress className="rail relative" style={{ "--cards": listings.length + 1 } as CSSProperties}>
      <div className="rail-pin">
        <Container className="flex items-end justify-between gap-6">
          <div>
            <h2 className="font-display text-4xl font-semibold leading-none text-snow sm:text-5xl">New on the market</h2>
            {isUsingSampleData && <p className="mt-3 text-ash">Sample listings, for preview only.</p>}
          </div>
          <Link href="/search" className="hidden shrink-0 items-center gap-2 font-medium text-snow hover:text-ember sm:inline-flex">
            All listings <ArrowRight size={18} />
          </Link>
        </Container>
        <div className="rail-window">
          <div className="rail-track">
            {listings.map((listing) => (
              <div key={listing.id} className="rail-card"><PropertyCard listing={listing} /></div>
            ))}
            <Link href="/search" className="rail-card group flex flex-col justify-between rounded-sm border border-line bg-panel p-8 transition-brand hover:border-ember">
              <span className="font-display text-4xl font-semibold leading-tight text-snow">See everything for sale in Grey Bruce</span>
              <ArrowRight size={40} className="text-ember transition-transform duration-300 group-hover:translate-x-2" />
            </Link>
          </div>
        </div>
      </div>
    </ScrollProgress>
  );
}
