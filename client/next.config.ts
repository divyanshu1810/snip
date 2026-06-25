import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://localhost:8080/api/:path*",
      },
      {
        source: "/:shortCode([a-zA-Z0-9_-]{3,20})",
        destination: "http://localhost:8080/:shortCode",
      },
    ];
  },
};

export default nextConfig;
