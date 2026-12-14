import type { Metadata } from "next";
import { Geist, Space_Grotesk } from "next/font/google";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { CursorAccent } from "@/components/motion/cursor-accent";
import { PageTransition } from "@/components/motion/page-transition";
import { isLocale, siteUrl, t } from "@/lib/i18n";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export function generateStaticParams() {
  return ["en", "id"].map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const raw = (await params).locale;
  const locale = isLocale(raw) ? raw : "en";
  const copy = t(locale);

  return {
    title: copy.name,
    description: copy.tagline,
    alternates: {
      canonical: siteUrl(`/${locale}`),
      languages: {
        en: siteUrl("/en"),
        id: siteUrl("/id"),
        "x-default": siteUrl("/en"),
      },
    },
    openGraph: {
      title: copy.name,
      description: copy.tagline,
      url: siteUrl(`/${locale}`),
      type: "website",
      locale,
      siteName: copy.name,
    },
    twitter: { card: "summary", title: copy.name, description: copy.tagline },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const raw = (await params).locale;
  // Unknown locale slugs 404 instead of rendering a wrong-language page.
  if (!isLocale(raw)) notFound();

  const copy = t(raw);

  return (
    <html
      lang={raw}
      className={`${geistSans.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-bg text-text">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-full focus:border focus:border-accent focus:bg-bg focus:px-4 focus:py-2"
        >
          {copy.skipToContent}
        </a>
        <SiteHeader locale={raw} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter locale={raw} />
        <CursorAccent />
        <PageTransition />
      </body>
    </html>
  );
}
