import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  turbopack: {
    resolveAlias: {
      "@point-of-sale/webserial-receipt-printer":
        "./node_modules/@point-of-sale/webserial-receipt-printer/dist/webserial-receipt-printer.esm.js",
      "@point-of-sale/webusb-receipt-printer":
        "./node_modules/@point-of-sale/webusb-receipt-printer/dist/webusb-receipt-printer.esm.js",
    },
  },
  webpack(config) {
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      "@point-of-sale/webserial-receipt-printer": path.resolve(
        process.cwd(),
        "node_modules/@point-of-sale/webserial-receipt-printer/dist/webserial-receipt-printer.esm.js"
      ),
      "@point-of-sale/webusb-receipt-printer": path.resolve(
        process.cwd(),
        "node_modules/@point-of-sale/webusb-receipt-printer/dist/webusb-receipt-printer.esm.js"
      ),
    };
    return config;
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.r2.dev",
      },
      {
        protocol: "https",
        hostname: "**.r2.cloudflarestorage.com",
      },
      {
        protocol: "https",
        hostname: "**.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
      ...(process.env.R2_PUBLIC_URL
        ? (() => {
            try {
              const u = new URL(process.env.R2_PUBLIC_URL);
              return [{ protocol: "https" as const, hostname: u.hostname }];
            } catch {
              return [];
            }
          })()
        : []),
    ],
  },
};

export default nextConfig;
