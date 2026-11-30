/** @type {import('next').NextConfig} */
const r2PublicBase = process.env.R2_PUBLIC_BASE_URL || "";
let r2Hostname = "";
try {
  if (r2PublicBase) r2Hostname = new URL(r2PublicBase).hostname;
} catch {
  r2Hostname = "";
}
if (!r2Hostname) r2Hostname = "pub-20578e3cf88147d88e00977f5d612a9d.r2.dev";

const nextConfig = {
  reactStrictMode: false,
  experimental: {
    serverComponentsExternalPackages: ["@aws-sdk/client-s3"],
  },
  webpack: (config, { dev }) => {
    // iCloud Drive breaks webpack's pack.gz rename cache
    if (dev) {
      config.cache = { type: "memory" };
    }
    return config;
  },
  images: {
    domains: [r2Hostname],
    remotePatterns: [
      {
        protocol: "https",
        hostname: r2Hostname,
        pathname: "/**",
      },
    ],
  },
};

module.exports = nextConfig;
