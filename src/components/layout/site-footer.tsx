import { CopyrightYear } from "@/components/layout/copyright-year";
import { ContactLinks } from "@/components/sections/contact-links";
import { sections, sectionLabel } from "@/config/sections";
import { t, type Locale } from "@/lib/i18n";

export function SiteFooter({ locale }: { locale: Locale }) {
  const copy = t(locale);

  return (
    <footer className="border-t border-line bg-surface px-6 py-12 sm:px-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span className="font-display text-lg">{copy.name}</span>
          <ContactLinks />
        </div>

        <nav aria-label={copy.footerNav}>
          <ul className="flex flex-wrap gap-4">
            {sections.map((id) => (
              <li key={id}>
                <a
                  href={`/${locale}#${id}`}
                  className="font-mono text-xs tracking-widest text-text-muted uppercase hover:text-accent"
                >
                  {sectionLabel(id, locale)}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-text-muted">
          <span>
            © <CopyrightYear /> {copy.name}. {copy.rights}
          </span>
          <a
            href="#main"
            className="font-mono text-xs tracking-widest uppercase hover:text-accent"
          >
            ↑ {copy.backToTop}
          </a>
        </div>
      </div>
    </footer>
  );
}
