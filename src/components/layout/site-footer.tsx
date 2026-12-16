import Link from "next/link";
import { CopyrightYear } from "@/components/layout/copyright-year";
import { sections, sectionLabel } from "@/config/sections";
import { t, type Locale } from "@/lib/i18n";

// The footer must not shrink. `html, body { height: 100% }` makes the body a fixed-height flex
// column, so a tall footer is the flex item that gives up space: it was collapsing to 129px and
// clipping its own content. shrink-0 pins it to its natural height. This is a latent bug the
// original short footer never exposed.
export function SiteFooter({ locale }: { locale: Locale }) {
  const copy = t(locale);

  return (
    <footer className="relative shrink-0 overflow-hidden border-t border-line bg-surface px-6 py-16 sm:px-12">
      {/* A single hairline that draws on entry: the page closes the way each section opens,
          instead of ending on a plain block of small links. */}
      <div className="motion-draw absolute inset-x-0 top-0 h-px bg-accent/40" aria-hidden="true" />

      <div className="mx-auto flex max-w-6xl flex-col gap-10">
        {/* Oversized closing wordmark: the last thing a visitor sees is the name at display
            scale, not another 16px label. It is decorative repetition of the h1, so it is
            aria-hidden and carries no heading semantics.
            Opacity is 55%, not 40%: at 40% the glyphs read as damaged text rather than as a
            deliberately recessive sign-off. This is decoration, not body copy, so it is exempt
            from the 4.5:1 floor the small metadata is held to. */}
        <p
          aria-hidden="true"
          className="font-display text-[clamp(1.75rem,5vw,3.5rem)] leading-[1.05] tracking-tight text-silver/55 select-none"
        >
          {copy.name}
        </p>

        <nav aria-label={copy.footerNav} className="border-t border-line pt-8">
          <ul className="flex flex-wrap gap-4">
            {sections.map((id) => (
              <li key={id}>
                <a
                  href={`/${locale}#${id}`}
                  className="font-mono text-xs tracking-widest text-text-muted uppercase transition-colors hover:text-accent motion-reduce:transition-none"
                >
                  {sectionLabel(id, locale)}
                </a>
              </li>
            ))}
            <li>
              <Link
                href={`/${locale}/blog`}
                className="font-mono text-xs tracking-widest text-text-muted uppercase no-underline transition-colors hover:text-accent motion-reduce:transition-none"
              >
                {copy.nav.blog}
              </Link>
            </li>
          </ul>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-text-muted">
          <span>
            © <CopyrightYear /> {copy.name}. {copy.rights}
          </span>
          <a
            href="#main"
            className="font-mono text-xs tracking-widest uppercase transition-colors hover:text-accent motion-reduce:transition-none"
          >
            ↑ {copy.backToTop}
          </a>
        </div>
      </div>
    </footer>
  );
}
