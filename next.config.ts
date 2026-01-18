import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable server actions for streaming responses
  experimental: {
    serverActions: {
      bodySizeLimit: '10mb', // Allow larger payloads for screenshots
    },
  },
};

export default nextConfig;
