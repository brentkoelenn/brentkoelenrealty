import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Old pages that may still be bookmarked or in Google.
  async redirects() {
    return [
      { source: "/waterfront", destination: "/search", permanent: true },
      { source: "/communities/:path*", destination: "/search", permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com", // sample listings only
      },
      // Real listing photos from CREA's DDF® feed are served from
      // realtor.ca media subdomains (exact hostname varies by listing/board),
      // so allow any realtor.ca subdomain over https.
      {
        protocol: "https",
        hostname: "**.realtor.ca",
      },
    ],
  },
};

export default nextConfig;
