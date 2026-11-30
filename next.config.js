/** @type {import('next').NextConfig} */
const r2PublicBase = process.env.R2_PUBLIC_BASE_URL || "";
let r2Hostname = "";
try {
  if (r2PublicBase) r2Hostname = new URL(r2PublicBase).hostname;
} catch {
  r2Hostname = "";
}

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
    domains: r2Hostname ? [r2Hostname] : [],
    remotePatterns: r2Hostname
      ? [
          {
            protocol: "https",
            hostname: r2Hostname,
            pathname: "/**",
          },
        ]
      : [],
  },
};

module.exports = nextConfig;
