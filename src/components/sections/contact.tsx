import { ContactLinks } from "@/components/sections/contact-links";
import { Section } from "@/components/ui/section";
import { t, type Locale } from "@/lib/i18n";

// Last section before the footer (PRD 4.3). Verified destinations only.
export function ContactSection({ locale }: { locale: Locale }) {
  const copy = t(locale);

  return (
    <Section
      id="contact"
      title={copy.nav.contact}
      index={copy.eyebrow.contact}
      intro={copy.contactIntro}
    >
      <ContactLinks size="lg" />
    </Section>
  );
}
