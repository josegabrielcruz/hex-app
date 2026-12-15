import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // Include font binary in the /api/og serverless bundle — Vercel won't trace it automatically
  outputFileTracingIncludes: {
    '/api/og': ['./node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff'],
  },
};

export default nextConfig;
