import type { Metadata } from "next";
import { cookies } from "next/headers";
import localFont from "next/font/local";
import { I18nProvider } from "@/lib/i18n";
import { LOCALE_COOKIE, type Locale } from "@/lib/i18n/format";
import "./globals.css";

// SPEC §3.3 — single font system-wide: LINE Seed Sans TH (Thai + Latin), files in src/fonts.
const lineSeed = localFont({
  variable: "--font-noto-thai", // name kept so globals.css (--font-sans) keeps resolving
  display: "swap",
  src: [
    { path: "../fonts/LINESeedSansTH_W_Th.woff2", weight: "100", style: "normal" },
    { path: "../fonts/LINESeedSansTH_W_Rg.woff2", weight: "400", style: "normal" },
    { path: "../fonts/LINESeedSansTH_W_Bd.woff2", weight: "700", style: "normal" },
    { path: "../fonts/LINESeedSansTH_W_XBd.woff2", weight: "800", style: "normal" },
    { path: "../fonts/LINESeedSansTH_W_He.woff2", weight: "900", style: "normal" },
  ],
});

export const metadata: Metadata = {
  title: "TMO Grading Queue",
  description: "ระบบจัดการคิวตรวจข้อสอบ TMO",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale: Locale = (await cookies()).get(LOCALE_COOKIE)?.value === "en" ? "en" : "th";
  return (
    <html lang={locale} className={`${lineSeed.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col" suppressHydrationWarning>
        <I18nProvider initialLocale={locale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
