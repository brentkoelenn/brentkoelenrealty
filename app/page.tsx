import Hero from "@/components/sections/Hero";
import ListingsRail from "@/components/sections/ListingsRail";
import MeetBrent from "@/components/sections/MeetBrent";
import FarmCTA from "@/components/sections/FarmCTA";
import FinalCTA from "@/components/sections/FinalCTA";

export const revalidate = 900;

export default function HomePage() {
  return (
    <>
      <Hero />
      <ListingsRail />
      <FarmCTA />
      <MeetBrent />
      <FinalCTA />
    </>
  );
}
