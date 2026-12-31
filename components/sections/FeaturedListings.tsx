import { listingService, isUsingSampleData } from "@/lib/listings/listingService";
import { safeListingCall } from "@/lib/listings/safeFetch";
import PropertyCard from "@/components/property/PropertyCard";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";

export default async function FeaturedListings() {
  const listings = await safeListingCall(() => listingService.getFeaturedListings(6), []);

  return (
    <section className="py-24 sm:py-32">
      <Container>
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
          <div>
            <h2 className="font-display text-4xl leading-tight text-ink sm:text-6xl">New on the market</h2>
            {isUsingSampleData && <p className="mt-4 text-stone">Sample listings, for preview only.</p>}
          </div>
          <Button href="/search" variant="outline" className="shrink-0">
            View All Listings
          </Button>
        </div>

        {listings.length > 0 ? (
          <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {listings.map((listing) => (
              <PropertyCard key={listing.id} listing={listing} />
            ))}
          </div>
        ) : (
          <p className="mt-12 text-sm text-stone">
            No listings are available to show right now. Check back shortly.
          </p>
        )}
      </Container>
    </section>
  );
}
