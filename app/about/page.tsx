import { Metadata } from "next";
import MeetBrent from "@/components/sections/MeetBrent";

export const metadata: Metadata = {
  title: "About",
  description:
    "Meet Brent Koelen, a REALTOR® with eXp Realty and The Kirstine-Ellis Group, serving buyers and sellers across Grey Bruce, Ontario in English and Dutch.",
};

export default function AboutPage() {
  return <MeetBrent onAboutPage />;
}
