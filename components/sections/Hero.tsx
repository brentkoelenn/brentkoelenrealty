import Image from "next/image";
import Button from "@/components/ui/Button";
import SearchBar from "@/components/search/SearchBar";
import Container from "@/components/ui/Container";
import Parallax from "@/components/motion/Parallax";

export default function Hero() {
  return (
    <>
      <section className="relative -mt-20 bg-ink">
        <Parallax speed={0.3}>
          <Image
            src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=2400&q=80"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        </Parallax>
        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/45 to-ink/60" />

        <Container className="relative flex min-h-[min(92svh,860px)] flex-col justify-end pt-40 pb-40 sm:pb-48">
          <div className="max-w-3xl animate-fade-up">
            <h1 className="font-display text-5xl leading-[1.02] text-white sm:text-7xl lg:text-8xl">
              Find your place in Grey Bruce.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/90 sm:text-xl">
              Homes, farms and farmland, with a REALTOR® who grew up on a farm.
            </p>
            <div className="mt-9 flex flex-col gap-4 sm:flex-row">
              <Button href="/home-value" size="lg">What&apos;s My Home Worth?</Button>
              <Button href="/buyers" size="lg" variant="outline" className="border-white/70 text-white hover:bg-white hover:text-ink">
                I&apos;m Looking to Buy
              </Button>
            </div>
          </div>
        </Container>
      </section>

      <Container className="relative z-10 -mt-24 sm:-mt-28">
        <SearchBar />
      </Container>
    </>
  );
}
