import Image from "next/image";
import Container from "@/components/ui/Container";
import ScrollProgress from "@/components/motion/ScrollProgress";
import { siteConfig } from "@/lib/config/site";

// Brent's intro video. It grows to full size as it scrolls into view, and the
// contact form sits directly below it because the video ends by pointing there.
export default function IntroVideo() {
  const video = siteConfig.introVideoId;

  return (
    <section className="pt-24 sm:pt-32">
      <Container>
        <h2 className="max-w-4xl font-display text-4xl font-semibold leading-none text-snow sm:text-6xl">
          Why work with a REALTOR®?
        </h2>
        <ScrollProgress mode="enter" className="mt-10">
          <div className="video-grow relative aspect-video overflow-hidden rounded-sm border border-line bg-panel shadow-2xl shadow-black/60">
            {video ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${video}?rel=0`}
                title="Brent Koelen on why it helps to work with a REALTOR®"
                loading="lazy"
                allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                className="absolute inset-0 h-full w-full"
              />
            ) : (
              <>
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_60%,#7a1f12,#1a0a08_55%,#0a0a0b)]" />
                <Image
                  src="/images/brand/brent-koelen-cutout.webp"
                  alt=""
                  fill
                  sizes="(max-width: 1280px) 100vw, 1216px"
                  className="object-contain object-[78%_bottom] pt-[5%]"
                />
                <p className="absolute bottom-[8%] left-[6%] font-display text-xl font-semibold text-snow sm:text-4xl">
                  Video coming soon
                </p>
              </>
            )}
          </div>
        </ScrollProgress>
      </Container>
    </section>
  );
}
