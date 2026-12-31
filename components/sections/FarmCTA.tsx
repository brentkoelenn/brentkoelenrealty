import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import Reveal from "@/components/motion/Reveal";

// Left open on purpose, so the fields behind it are the picture.
export default function FarmCTA() {
  return (
    <section className="flex min-h-[125svh] flex-col justify-start pt-[24svh]">
      <Container>
        <Reveal>
          <h2 className="max-w-5xl font-display text-[clamp(2.6rem,7.4vw,7.5rem)] font-semibold leading-[0.95] text-snow">
            Thinking of selling the farm?
          </h2>
          <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
            <p className="max-w-md text-lg leading-relaxed text-snow/85">
              Let&apos;s talk about your land, your goals and what the market may support.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button href="/farms#farm-valuation" size="lg">Get a Farm Valuation</Button>
              <Button href="/farms" size="lg" variant="outline">See Farms for Sale</Button>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
