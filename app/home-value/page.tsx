import { Metadata } from "next";
import Container from "@/components/ui/Container";
import PageIntro from "@/components/ui/PageIntro";
import LeadForm from "@/components/forms/LeadForm";

export const metadata: Metadata = {
  title: "What's My Home Worth? | Free Opinion of Value",
  description: "Get a personal opinion of value for your home in Grey Bruce or Bruce County, Ontario from REALTOR® Brent Koelen.",
};

export default function HomeValuePage() {
  return (
    <Container className="grid items-start gap-12 py-14 sm:py-20 lg:grid-cols-2 lg:gap-20">
      <PageIntro title="What's your home worth?">
        <p>
          I look at your home and recent local sales myself, then give you an opinion of value. It&apos;s
          free, it&apos;s not an automated estimate, and there&apos;s no obligation to list.
        </p>
      </PageIntro>
      <div className="rounded-sm border border-line bg-panel p-6 sm:p-9">
        <LeadForm
          topic="Opinion of value"
          messageLabel="Tell me about your home"
          messagePlaceholder="The address, and anything you'd like me to know"
          buttonLabel="Get My Home Value"
        />
      </div>
    </Container>
  );
}
