import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // /api/og 가 Edge 런타임을 쓰므로 cacheComponents 는 켜지 않는다 (둘은 함께 쓸 수 없다).
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          // 관리 링크(?key=)가 외부 사이트의 referrer 로 새지 않게 한다.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
