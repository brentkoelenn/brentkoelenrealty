import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import HomeSearch from "@/components/search/HomeSearch";
import ScrollProgress from "@/components/motion/ScrollProgress";

export default function Hero() {
  return (
    <ScrollProgress className="relative -mt-20 h-[165svh]">
      <div className="hero-pin sticky top-0 flex h-svh flex-col justify-end overflow-hidden pb-10 sm:pb-14">
        <Container>
          <h1 className="font-display text-[clamp(2.2rem,10.2vw,9.5rem)] font-semibold leading-[0.92] text-snow">
            <span className="line-mask"><span className="line-rise">Find your place</span></span>
            <span className="line-mask"><span className="line-rise [animation-delay:120ms]">in Grey Bruce.</span></span>
          </h1>
          <div className="mt-8 grid items-end gap-8 lg:grid-cols-[1fr_minmax(0,30rem)] lg:gap-16">
            <div className="animate-fade-up [animation-delay:350ms]">
              <p className="max-w-md text-lg leading-relaxed text-snow/85">
                Homes, farms and farmland, with a REALTOR® who grew up on a farm.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Button href="/home-value" size="lg">What&apos;s My Home Worth?</Button>
                <Button href="/buyers" size="lg" variant="outline">I&apos;m Looking to Buy</Button>
              </div>
            </div>
            <div className="animate-fade-up [animation-delay:450ms]"><HomeSearch /></div>
          </div>
        </Container>
      </div>
    </ScrollProgress>
  );
}
