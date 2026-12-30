import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { SiteAnalytics } from "@/shared/components/SiteAnalytics";
import { SITE, siteUrl } from "@/shared/config";

const title = `${SITE.name} — ${SITE.tagline}`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: title, template: `%s | ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: { type: "website", siteName: SITE.name, locale: "ko_KR", title, description: SITE.description, images: ["/api/og"] },
  twitter: { card: "summary_large_image", title, description: SITE.description, images: ["/api/og"] },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0B0C10",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body>
        {children}
        <SiteAnalytics vercel={Boolean(process.env.VERCEL)} gaId={process.env.NEXT_PUBLIC_GA_ID} />
      </body>
    </html>
  );
}
