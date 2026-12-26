import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["mongodb"],
  experimental: {
    serverActions: {
      bodySizeLimit: "5mb",
    },
  },
  images: {
    localPatterns: [
      { pathname: "/uploads/**", search: "" },
      { pathname: "/api/images/**", search: "" },
    ],
  },
};

export default nextConfig;
