import { Metadata } from "next";
import Container from "@/components/ui/Container";
import LeadForm from "@/components/forms/LeadForm";
import { siteConfig } from "@/lib/config/site";
import { InstagramIcon, FacebookIcon } from "@/components/ui/SocialIcons";
import { Phone, Mail } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with Brent Koelen, REALTOR® with eXp Realty, about buying or selling homes and farms in Grey Bruce and Bruce County, Ontario.",
};

export default function ContactPage() {
  return (
    <div className="py-14 sm:py-20">
      <Container>
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-12">
          <div className="lg:col-span-2">
            <h1 className="font-display font-semibold text-5xl sm:text-7xl leading-none text-snow">Let&apos;s talk.</h1>
            <p className="mt-4 text-ash leading-relaxed">
              Whether you have a quick question or are ready to get started, I&apos;d love to hear
              from you.
            </p>

            <div className="mt-8 space-y-4 text-lg">
              <div className="flex items-center gap-3">
                <Phone size={17} className="text-ember" />
                <a href={siteConfig.contact.phoneHref} className="text-snow hover:text-ember transition-brand">
                  {siteConfig.contact.phone}
                </a>
              </div>
              <div className="flex items-center gap-3">
                <Mail size={17} className="text-ember" />
                <a href={siteConfig.contact.emailHref} className="text-snow hover:text-ember transition-brand">
                  {siteConfig.contact.email}
                </a>
              </div>
            </div>

            <div className="flex gap-4 mt-6">
              <a href={siteConfig.contact.instagram} aria-label="Instagram" className="text-ash hover:text-ember transition-brand">
                <InstagramIcon size={20} />
              </a>
              <a href={siteConfig.contact.facebook} aria-label="Facebook" className="text-ash hover:text-ember transition-brand">
                <FacebookIcon size={20} />
              </a>
            </div>
          </div>

          <div className="lg:col-span-3 bg-panel border border-line rounded-sm p-6 sm:p-8">
            <LeadForm topic="Contact page" />
          </div>
        </div>
      </Container>
    </div>
  );
}
