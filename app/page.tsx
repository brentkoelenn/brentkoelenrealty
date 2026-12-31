import Hero from "@/components/sections/Hero";
import MeetBrent from "@/components/sections/MeetBrent";
import FarmCTA from "@/components/sections/FarmCTA";
import ContactSection from "@/components/sections/ContactSection";
import IntroVideo from "@/components/sections/IntroVideo";

export default function HomePage() {
  return (
    <>
      <Hero />
      <IntroVideo />
      <ContactSection />
      <FarmCTA />
      <MeetBrent />
    </>
  );
}
