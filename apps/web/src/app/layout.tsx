import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { fontVars } from "@/lib/fonts";
import { BRAND } from "@/lib/site";

export const metadata: Metadata = {
  title: { default: `${BRAND} · Live placement prep`, template: `%s · ${BRAND}` },
  description: "Live placement-prep classes with real tutors, every week.",
};

export const viewport: Viewport = {
  themeColor: "#FFF7F7",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fontVars} antialiased`}>
      <body className="font-sans">
        <noscript>
          <style>{"[data-anim]{visibility:visible!important}"}</style>
        </noscript>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
