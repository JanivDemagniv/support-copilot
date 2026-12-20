import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // transformers.js loads native ONNX binaries, so Next.js must not bundle it.
  serverExternalPackages: ["@huggingface/transformers"],
};

export default nextConfig;
