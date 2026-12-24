import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingIncludes: {
    "/sheets/**": [
      "./node_modules/pretendard/dist/public/static/alternative/Pretendard-Regular.ttf",
      "./node_modules/pretendard/dist/public/static/alternative/Pretendard-Bold.ttf",
    ],
    "/share/**": [
      "./node_modules/pretendard/dist/web/static/woff/Pretendard-Bold.woff",
    ],
  },
};

export default nextConfig;
