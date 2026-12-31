import { Metadata } from "next";
import Container from "@/components/ui/Container";
import PageIntro from "@/components/ui/PageIntro";
import LeadForm from "@/components/forms/LeadForm";
import Button from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Buy a Home in Grey Bruce & Bruce County",
  description: "Tell Brent Koelen what you're looking for in Grey Bruce or Bruce County, Ontario, and he'll help you find it.",
};

export default function BuyersPage() {
  return (
    <Container className="grid items-start gap-12 py-14 sm:py-20 lg:grid-cols-2 lg:gap-20">
      <div>
        <PageIntro title="Let's find your next home.">
          Tell me what you have in mind and I&apos;ll follow up with properties that fit.
        </PageIntro>
        <Button href="/search" variant="outline" className="mt-8">Browse Homes for Sale</Button>
      </div>
      <div className="rounded-sm border border-line bg-panel p-6 sm:p-9">
        <LeadForm
          topic="Looking to buy"
          messageLabel="What are you looking for?"
          messagePlaceholder="Town, budget, number of bedrooms, when you'd like to move..."
          buttonLabel="Help Me Find a Home"
        />
      </div>
    </Container>
  );
}
