import type { Metadata } from "next";
import { Geist, Space_Grotesk } from "next/font/google";
import { notFound } from "next/navigation";
import { isLocale, t } from "@/lib/i18n";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

export function generateStaticParams() {
  return ["en", "id"].map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  title: "Eduardus Defino Ananda Hutama",
  description: t("en").tagline,
};

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const raw = (await params).locale;
  // Unknown locale slugs 404 instead of rendering a wrong-language page.
  if (!isLocale(raw)) notFound();

  return (
    <html
      lang={raw}
      className={`${geistSans.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
