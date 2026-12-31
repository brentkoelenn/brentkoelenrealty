import Image from "next/image";
import Container from "@/components/ui/Container";
import Button from "@/components/ui/Button";
import Parallax from "@/components/motion/Parallax";
import Reveal from "@/components/motion/Reveal";

export default function FarmCTA() {
  return (
    <section className="relative bg-ink">
      <Parallax>
        <Image
          src="https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=2400&q=80"
          alt=""
          fill
          sizes="100vw"
          className="object-cover"
        />
      </Parallax>
      <div className="absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/70 to-ink/25" />
      <Container className="relative py-32 sm:py-48">
        <Reveal className="max-w-xl">
          <h2 className="font-display text-4xl leading-tight text-white sm:text-6xl">Thinking of selling your farm?</h2>
          <p className="mt-5 text-lg leading-relaxed text-white/90">
            Let&apos;s talk about your property, your goals and what the market may support.
          </p>
          <div className="mt-9 flex flex-col gap-4 sm:flex-row">
            <Button href="/farms#farm-valuation" size="lg">Get a Farm Valuation</Button>
            <Button href="/farms" size="lg" variant="outline" className="border-white/70 text-white hover:bg-white hover:text-ink">
              See Farms for Sale
            </Button>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
