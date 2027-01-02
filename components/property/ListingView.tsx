"use client";

import { useEffect } from "react";

// CREA requires websites showing DDF listings to report each listing view.
// The visitor is only identified by a random number kept in their browser.
export default function ListingView({ listingKey, destinationId }: { listingKey: string; destinationId: number }) {
  useEffect(() => {
    let visitor = "";
    try {
      visitor = localStorage.getItem("visitor") ?? "";
      if (!visitor) localStorage.setItem("visitor", (visitor = crypto.randomUUID()));
    } catch {
      visitor = crypto.randomUUID();
    }
    const query = new URLSearchParams({
      ListingID: listingKey,
      DestinationID: String(destinationId),
      EventType: "view",
      UUID: `${visitor}-${destinationId}`,
      ReferralURL: window.location.origin,
      LanguageID: "1",
    });
    fetch(`https://analytics.crea.ca/LogEvents.svc/LogEvents?${query}`, { mode: "no-cors", keepalive: true }).catch(() => {});
  }, [listingKey, destinationId]);
  return null;
}
