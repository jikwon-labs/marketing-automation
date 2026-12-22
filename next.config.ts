import type { NextConfig } from "next";

// 화면이 모두 로그인한 사람의 데이터라서 정적 캐시(cacheComponents)는 켜지 않는다.
const nextConfig: NextConfig = {
  // 로그인 링크가 127.0.0.1 로 열린다. 허용하지 않으면 개발 중에 화면만 뜨고 버튼이 눌리지 않는다.
  allowedDevOrigins: ["127.0.0.1"],
  // 개발용 배지가 로그아웃, 알림, 바로가기를 가리지 않게 끈다. 오류 화면은 그대로 뜬다.
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["./scripts/font-display.cjs", "@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
