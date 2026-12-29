import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import { withSerwist } from "@serwist/turbopack";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

if (process.env.NODE_ENV === "development") {
  initOpenNextCloudflareForDev();
}

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  /** Avoid RSC + Base UI hook mismatches until UI primitives are all client-scoped. */
  reactCompiler: false,
  transpilePackages: [
    "agents",
    "@cloudflare/ai-chat",
    "ai",
    "@ai-sdk/react",
    "partysocket",
  ],
  /** Fly Docker only; Cloudflare OpenNext uses default output. */
  ...(process.env.NEXT_STANDALONE === "1" ? { output: "standalone" as const } : {}),
  /** Serwist SW route; required for OpenNext/Cloudflare bundle (see serwist#335). */
  serverExternalPackages: ["@serwist/turbopack", "esbuild", "esbuild-wasm"],
  async rewrites() {
    const aiUpstream =
      process.env.AI_SERVICE_URL?.trim().replace(/\/$/, "") ||
      "http://127.0.0.1:8787";
    return {
      beforeFiles: [
        {
          source: "/api/ai/agents/:path*",
          destination: `${aiUpstream}/agents/:path*`,
        },
      ],
    };
  },
  async redirects() {
    return [
      { source: "/ai", destination: "/asistenti", permanent: false },
      { source: "/ai/:path*", destination: "/asistenti/:path*", permanent: false },
      { source: "/quizzes", destination: "/theory", permanent: true },
      { source: "/quizzes/:path*", destination: "/theory/:path*", permanent: true },
      { source: "/sarchvevi", destination: "/kvizi", permanent: true },
    ];
  },
  /** Dev: allow localhost and 127.0.0.1 so HMR + Maps match production behavior. */
  allowedDevOrigins: ["localhost", "127.0.0.1"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "s3-instructor-bucket.s3.eu-north-1.amazonaws.com",
      },
      {
        protocol: "https",
        hostname: "raw.githubusercontent.com",
      },
    ],
  },
};

const config = withSerwist(withNextIntl(nextConfig));

export default config;
