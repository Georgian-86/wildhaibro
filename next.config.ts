import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async redirects() {
    // Internal design-review pages and demo routes must not be public.
    return [
      { source: "/options", destination: "/", permanent: false },
      { source: "/styleguide", destination: "/", permanent: false },
      { source: "/pass/demo-token", destination: "/", permanent: false },
      { source: "/s/demo-token", destination: "/", permanent: false },
      { source: "/s/demo-token/done", destination: "/", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
