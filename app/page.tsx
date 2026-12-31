import Hero from "@/components/sections/Hero";
import FeaturedListings from "@/components/sections/FeaturedListings";
import MeetBrent from "@/components/sections/MeetBrent";
import FarmCTA from "@/components/sections/FarmCTA";
import FinalCTA from "@/components/sections/FinalCTA";

export const revalidate = 900;

export default function HomePage() {
  return (
    <>
      <Hero />
      <FeaturedListings />
      <FarmCTA />
      <MeetBrent />
      <FinalCTA />
    </>
  );
}
