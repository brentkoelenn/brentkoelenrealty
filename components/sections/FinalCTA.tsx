import Container from "@/components/ui/Container";
import LeadForm from "@/components/forms/LeadForm";
import Reveal from "@/components/motion/Reveal";
import { siteConfig } from "@/lib/config/site";

export default function FinalCTA() {
  return (
    <section className="bg-brand-red py-24 sm:py-32">
      <Container>
        <Reveal className="grid items-start gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="font-display text-4xl leading-tight text-white sm:text-6xl">Buying, selling or just curious?</h2>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-white/90">
              Leave your name and the best way to reach you. I&apos;ll take it from there.
            </p>
            <a href={siteConfig.contact.phoneHref} className="mt-8 inline-block text-2xl font-semibold text-white hover:underline">
              {siteConfig.contact.phone}
            </a>
          </div>
          <div className="rounded-sm bg-white p-6 sm:p-9">
            <LeadForm topic="Home page" messagePlaceholder="I'm thinking of selling, looking to buy, or want to know what my place is worth..." />
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
