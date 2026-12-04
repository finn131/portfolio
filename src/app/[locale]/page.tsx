import { ContactSection } from "@/components/sections/contact";
import { FeaturedProjects } from "@/components/sections/featured-projects";
import { HeroSection } from "@/components/sections/hero";
import { fetchAllRepoMetadata } from "@/lib/github";
import { isLocale, siteUrl, t } from "@/lib/i18n";

// Schema.org Person and WebSite (roadmap Track B 2). Only fields confirmed by the owner
// are emitted: name, locale URLs, and the two approved profile links (PRD 12).
function homepageJsonLd(locale: "en" | "id") {
  const copy = t(locale);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        name: copy.name,
        url: siteUrl(`/${locale}`),
        sameAs: [
          "https://github.com/finn131",
          "https://buktikarya.id/contributors/eduardus-defino-ananda-hutama",
        ],
      },
      {
        "@type": "WebSite",
        name: copy.name,
        url: siteUrl(`/${locale}`),
        inLanguage: locale === "en" ? "en-US" : "id-ID",
      },
    ],
  };
}

// PRD 4.3 homepage order. Sections without verified content (About, Skills, Experience
// and Achievements) are not rendered, so navigation never links to an empty region.
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const raw = (await params).locale;
  const locale = isLocale(raw) ? raw : "en";
  const metadata = await fetchAllRepoMetadata();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homepageJsonLd(locale)) }}
      />
      <HeroSection locale={locale} />
      <FeaturedProjects locale={locale} metadata={metadata} />
      <ContactSection locale={locale} />
    </>
  );
}
