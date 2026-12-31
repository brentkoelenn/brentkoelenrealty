import Image from "next/image";
import Link from "next/link";
import Container from "@/components/ui/Container";
import LitText from "@/components/motion/LitText";
import ScrollProgress from "@/components/motion/ScrollProgress";
import { siteConfig } from "@/lib/config/site";

// Shows the intro video once siteConfig.introVideoId is filled in (About page), and the
// portrait until then.
export default function MeetBrent({ onAboutPage = false }: { onAboutPage?: boolean }) {
  // The home page has its own video section further up.
  const video = onAboutPage ? siteConfig.introVideoId : "";
  const Heading = onAboutPage ? "h1" : "h2";
  const story =
    "I grew up on a large pig farm. I know what a place means to the people who live and work on it, and I bring that to every home and farm I sell.";

  return (
    <section className={onAboutPage ? "pt-10" : "pt-32 pb-10 sm:pt-48"}>
      <Container>
        <Heading className="font-display text-4xl font-semibold leading-none text-snow sm:text-6xl">Meet Brent</Heading>
        {video && (
          <div className="relative mt-10 aspect-video overflow-hidden rounded-sm bg-panel">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${video}`}
              title="Meet Brent Koelen"
              loading="lazy"
              allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 h-full w-full"
            />
          </div>
        )}
        <div className={video ? "mt-12 pb-24" : "mt-10 grid items-end gap-10 lg:grid-cols-12 lg:gap-16"}>
          <div className={video ? "max-w-4xl" : "lg:col-span-7 lg:pb-24"}>
            {onAboutPage ? (
              <p className="text-2xl font-medium leading-snug text-snow sm:text-4xl">{story}</p>
            ) : (
              <LitText text={story} className="text-2xl font-medium leading-snug text-snow sm:text-[2.6rem]" />
            )}
            <p className="mt-10 max-w-xl text-lg leading-relaxed text-ash">
              I&apos;m a Sales Representative with eXp Realty and The Kirstine-Ellis Group, working across Grey
              Bruce in English and Dutch.
            </p>
            <p className="mt-8 flex flex-wrap gap-x-10 gap-y-4 text-lg font-semibold">
              <a href={siteConfig.contact.phoneHref} className="text-snow underline decoration-ember decoration-2 underline-offset-8 hover:text-ember">{siteConfig.contact.phone}</a>
              <Link href={onAboutPage ? "/contact" : "/#contact"} className="text-snow underline decoration-ember decoration-2 underline-offset-8 hover:text-ember">Send me a message</Link>
            </p>
          </div>
          {!video && (
            <ScrollProgress mode="enter" className="portrait relative mx-auto aspect-[10/12] w-full max-w-md lg:col-span-5 lg:max-w-none">
              <div className="portrait-glow" />
              <Image
                src="/images/brand/brent-koelen-cutout.webp"
                alt="Brent Koelen"
                fill
                priority={onAboutPage}
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="portrait-image object-contain object-bottom"
              />
            </ScrollProgress>
          )}
        </div>
      </Container>
    </section>
  );
}
