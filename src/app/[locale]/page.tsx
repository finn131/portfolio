import { ContactLinks } from "@/components/sections/contact-links";
import { Section } from "@/components/ui/section";
import { isLocale, t } from "@/lib/i18n";

// Hero and the remaining sections arrive on D3. Contact exists now because its
// destinations are verified.
export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const raw = (await params).locale;
  const locale = isLocale(raw) ? raw : "en";
  const copy = t(locale);

  return (
    <>
      <section id="home" className="scroll-mt-24 px-6 pt-32 pb-20 sm:px-12">
        <h1 className="font-display text-4xl leading-tight tracking-tight sm:text-6xl">
          {copy.name}
        </h1>
        <p className="mt-4 max-w-prose font-display text-xl text-accent sm:text-2xl">
          {copy.tagline}
        </p>
      </section>

      <Section id="contact" title={copy.nav.contact} intro={copy.contactIntro}>
        <ContactLinks size="lg" />
      </Section>
    </>
  );
}
