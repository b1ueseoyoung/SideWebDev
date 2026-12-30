"use client";

import { Analytics } from "@vercel/analytics/react";
import Script from "next/script";

/** 관리 링크의 ?key= 가 통계에 남지 않도록 주소에서 물음표 뒤를 뗀다. */
export function SiteAnalytics({ vercel, gaId }: { vercel: boolean; gaId?: string }) {
  return (
    <>
      {vercel && <Analytics beforeSend={(event) => ({ ...event, url: event.url.split("?")[0]! })} />}
      {gaId && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag("js",new Date());gtag("config",${JSON.stringify(gaId)},{page_location:location.origin+location.pathname,page_referrer:document.referrer.split("?")[0]});`}
          </Script>
        </>
      )}
    </>
  );
}
