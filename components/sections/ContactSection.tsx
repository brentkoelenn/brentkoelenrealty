import Container from "@/components/ui/Container";
import LeadForm from "@/components/forms/LeadForm";
import Reveal from "@/components/motion/Reveal";
import { siteConfig } from "@/lib/config/site";

export default function ContactSection() {
  return (
    <section id="contact" className="scroll-mt-20 pt-16 pb-28 sm:pt-20 sm:pb-40">
      <Container>
        <Reveal className="grid items-start gap-12 lg:grid-cols-2 lg:gap-20">
          <div>
            <h2 className="font-display text-5xl font-semibold leading-[0.95] text-snow sm:text-7xl">Let&apos;s talk.</h2>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-snow/85">
              Buying, selling or just curious what your place is worth? Leave your name and the best way to reach you.
            </p>
            <a href={siteConfig.contact.phoneHref} className="mt-8 inline-block font-display text-3xl font-semibold text-snow hover:text-ember">
              {siteConfig.contact.phone}
            </a>
          </div>
          <div className="rounded-sm border border-line bg-void/85 p-6 backdrop-blur-md sm:p-9">
            <LeadForm topic="Home page, under the video" messagePlaceholder="I'm thinking of selling, or looking for a place near..." />
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
