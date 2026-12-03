import { ContactSection } from "@/components/sections/contact";
import { FeaturedProjects } from "@/components/sections/featured-projects";
import { HeroSection } from "@/components/sections/hero";
import { fetchAllRepoMetadata } from "@/lib/github";
import { isLocale } from "@/lib/i18n";

// PRD 4.3 homepage order. Sections without verified content (About, Skills, Experience
// and Achievements) are not rendered, so navigation never links to an empty region.
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const raw = (await params).locale;
  const locale = isLocale(raw) ? raw : "en";
  const metadata = await fetchAllRepoMetadata();

  return (
    <>
      <HeroSection locale={locale} />
      <FeaturedProjects locale={locale} metadata={metadata} />
      <ContactSection locale={locale} />
    </>
  );
}
