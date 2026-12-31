import Image from "next/image";
import Link from "next/link";
import Container from "@/components/ui/Container";
import Reveal from "@/components/motion/Reveal";
import { siteConfig } from "@/lib/config/site";

// Shows the intro video once siteConfig.aboutVideoId is filled in, and the
// headshot until then.
export default function MeetBrent({ onAboutPage = false }: { onAboutPage?: boolean }) {
  const video = siteConfig.aboutVideoId;
  const Heading = onAboutPage ? "h1" : "h2";

  return (
    <section className={onAboutPage ? "py-14 sm:py-20" : "bg-white py-24 sm:py-32"}>
      <Container>
        <Reveal className={video ? "mx-auto max-w-4xl" : "grid items-center gap-10 lg:grid-cols-12 lg:gap-16"}>
          {video ? (
            <div className="relative aspect-video overflow-hidden rounded-sm bg-ink">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${video}`}
                title="Meet Brent Koelen"
                loading="lazy"
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="absolute inset-0 h-full w-full"
              />
            </div>
          ) : (
            <div className="relative aspect-[4/5] overflow-hidden rounded-sm border border-fog bg-white lg:col-span-5">
              <Image
                src="/images/brand/brent-koelen-headshot.png"
                alt="Brent Koelen"
                fill
                priority={onAboutPage}
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover"
              />
            </div>
          )}
          <div className={video ? "mt-10" : "lg:col-span-7"}>
            <Heading className="font-display text-4xl leading-tight text-ink sm:text-6xl">Meet Brent</Heading>
            <div className="mt-6 max-w-xl space-y-4 text-lg leading-relaxed text-stone">
              <p>
                I grew up on a large pig farm, so I know what a rural property means to the people
                who live and work on it.
              </p>
              <p>
                I&apos;m a Sales Representative with eXp Realty and The Kirstine-Ellis Group, helping people buy
                and sell across Grey Bruce. I work in English and Dutch.
              </p>
            </div>
            <p className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-lg">
              <a href={siteConfig.contact.phoneHref} className="font-semibold text-ink underline decoration-brand-red decoration-2 underline-offset-8 hover:text-brand-red">
                {siteConfig.contact.phone}
              </a>
              <Link href="/contact" className="font-semibold text-ink underline decoration-brand-red decoration-2 underline-offset-8 hover:text-brand-red">
                Send me a message
              </Link>
            </p>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
