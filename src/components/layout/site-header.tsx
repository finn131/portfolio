"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { cx } from "@/lib/cx";
import { Monogram } from "@/components/brand/monogram";
import { LanguageSwitcher } from "@/components/navigation/language-switcher";
import { sections, sectionLabel } from "@/config/sections";
import { t, type Locale } from "@/lib/i18n";

// Scroll state is visual only. Without JavaScript the navbar still renders, just
// without the surfaced background (PRD 9.1, 17.1).
function useScrolled() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return scrolled;
}

export function SiteHeader({ locale }: { locale: Locale }) {
  const copy = t(locale);
  const scrolled = useScrolled();
  const [open, setOpen] = useState(false);

  // Homepage sections come from the shared sections list (anchors). Blog is a route, not a
  // homepage anchor, so it is appended here rather than added to sections - sections also drives
  // the footer anchor list and the "navigation lists exactly the rendered sections" test.
  const items = [
    ...sections.map((id) => ({
      href: `/${locale}#${id}`,
      label: sectionLabel(id, locale),
    })),
    { href: `/${locale}/blog`, label: copy.nav.blog },
  ];

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    // Move focus into the overlay so keyboard users are not left behind the header.
    document.querySelector<HTMLElement>("#site-menu a[tabindex='0']")?.focus();
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <header
        className={cx(
          "fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 motion-reduce:transition-none",
          scrolled
            ? "border-line bg-bg/85 backdrop-blur-md"
            : "border-transparent bg-transparent",
        )}
      >
        <nav
          aria-label={copy.nav.home}
          className="mx-auto flex max-w-6xl items-center gap-4 px-6 py-4 sm:px-12"
        >
          <Link
            href={`/${locale}`}
            aria-label={copy.name}
            className="flex items-center gap-2 text-silver no-underline hover:text-text"
          >
            <Monogram className="h-7 w-7" />
            <span className="hidden font-display text-sm tracking-widest uppercase sm:inline">
              {copy.name}
            </span>
          </Link>

          <ul className="ml-auto hidden items-center gap-6 sm:flex">
            {items.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  className="font-mono text-xs tracking-widest text-text-secondary uppercase hover:text-accent"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="ml-auto flex items-center gap-2 sm:ml-0">
            <LanguageSwitcher locale={locale} />
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-controls="site-menu"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-line hover:border-accent hover:text-accent"
            >
              <span className="sr-only">{open ? copy.closeMenu : copy.openMenu}</span>
              <span aria-hidden="true" className="flex w-5 flex-col gap-1">
                <span
                  className={cx(
                    "block h-px w-5 bg-current transition-transform motion-reduce:transition-none",
                    open && "translate-y-[5px] rotate-45",
                  )}
                />
                <span
                  className={cx(
                    "block h-px w-5 bg-current transition-opacity motion-reduce:transition-none",
                    open && "opacity-0",
                  )}
                />
                <span
                  className={cx(
                    "block h-px w-5 bg-current transition-transform motion-reduce:transition-none",
                    open && "-translate-y-[5px] -rotate-45",
                  )}
                />
              </span>
            </button>
          </div>
        </nav>
      </header>

      {/* Overlay menu (PRD 9.1): the same anchors on desktop and mobile, so touch and
          keyboard behavior is identical and no menu is hover-dependent. */}
      <div
        id="site-menu"
        aria-hidden={!open}
        className={cx(
          "fixed inset-0 z-40 flex flex-col justify-center bg-bg/95 backdrop-blur-xl transition-opacity duration-300 motion-reduce:transition-none",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        <ul className="flex flex-col px-6 sm:px-12">
          {items.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                onClick={() => setOpen(false)}
                tabIndex={open ? 0 : -1}
                className="block py-4 font-display text-3xl tracking-tight no-underline hover:text-accent"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
