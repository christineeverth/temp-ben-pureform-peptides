import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";
import Providers from "@/components/layout/Providers";
import CartDrawer from "@/components/cart/CartDrawer";
import AgeGate from "@/components/AgeGate";
import Script from "next/script";

// Only inject the Google Tag when an ID is explicitly configured. With the env
// var unset, no gtag script loads and the googleTag.ts helpers all no-op
// (they guard on window.gtag), so the site degrades gracefully without errors.
const GOOGLE_TAG_ID = process.env.NEXT_PUBLIC_GOOGLE_TAG_ID?.trim() || null;
const GOAFFPRO_SHOP_ID = process.env.NEXT_PUBLIC_GOAFFPRO_SHOP_ID ?? "xwsrpxrlzd";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Pure Form Peptides — Research Peptides Australia",
  description:
    "Australia's trusted source for research-grade peptides — unmatched purity, fast local shipping. 99%+ purity, lab tested, fast AU shipping.",
  icons: {
    icon: "/seo/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={dmSans.variable}>
      <body className="min-h-dvh antialiased">
        <Providers>
          {children}
          <CartDrawer />
          <AgeGate />
        </Providers>
        {GOOGLE_TAG_ID && (
          <>
            <Script
              id="google-tag-src"
              src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_TAG_ID}`}
              strategy="beforeInteractive"
            />
            <Script id="google-tag" strategy="beforeInteractive">{`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              window.gtag = window.gtag || gtag;
              gtag('js', new Date());
              gtag('config', '${GOOGLE_TAG_ID}');
            `}</Script>
          </>
        )}
        <Script
          id="goaffpro-loader"
          src={`https://api.goaffpro.com/loader.js?shop=${GOAFFPRO_SHOP_ID}`}
          strategy="beforeInteractive"
        />
        <Script id="tiktok-pixel" strategy="afterInteractive">{`
          !function (w, d, t) {
            w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=document.createElement("script");n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};
            ttq.load('D7HC8S3C77UBV63HR5D0');
            ttq.page();
          }(window, document, 'ttq');
        `}</Script>
      </body>
    </html>
  );
}
