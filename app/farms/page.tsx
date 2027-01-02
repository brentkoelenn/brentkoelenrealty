import { Metadata } from "next";
import Container from "@/components/ui/Container";
import PageIntro from "@/components/ui/PageIntro";
import PropertyCard from "@/components/property/PropertyCard";
import LeadForm from "@/components/forms/LeadForm";
import { listingService } from "@/lib/listings/listingService";
import { tryListingCall } from "@/lib/listings/safeFetch";
import ListingsUnavailable from "@/components/property/ListingsUnavailable";

export const metadata: Metadata = {
  title: "Farms & Farmland for Sale in Grey Bruce & Bruce County",
  description: "Browse farms and farmland for sale across Grey Bruce and Bruce County, Ontario with REALTOR® Brent Koelen.",
};

export const revalidate = 900;

export default async function FarmsPage() {
  const { data: listings, problem } = await tryListingCall(() => listingService.getFarmListings(), []);

  return (
    <Container className="py-14 sm:py-20">
      <PageIntro title="Farms & farmland">
        Working farms and farmland for sale across Grey Bruce, largest first.
      </PageIntro>

      {problem ? (
        <ListingsUnavailable problem={problem} />
      ) : listings.length > 0 ? (
        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3">
          {listings.map((listing) => (
            <PropertyCard key={listing.id} listing={listing} />
          ))}
        </div>
      ) : (
        <p className="mt-12 text-ash">
          No farms to show right now. Leave me a note below and I&apos;ll let you know when one comes up.
        </p>
      )}

      <div id="farm-valuation" className="mt-24 grid scroll-mt-28 items-start gap-12 lg:grid-cols-2 lg:gap-20">
        <div>
          <h2 className="font-display text-4xl font-semibold leading-none text-snow sm:text-5xl">Selling a farm, or looking for one?</h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-ash">
            Tell me a bit about it and I&apos;ll get back to you personally.
          </p>
        </div>
        <div className="rounded-sm border border-line bg-panel p-6 sm:p-9">
          <LeadForm
            topic="Farm"
            messageLabel="Tell me about the farm"
            messagePlaceholder="Location, acreage, buildings, or what you're looking for"
          />
        </div>
      </div>
    </Container>
  );
}
