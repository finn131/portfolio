"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { otherLocale, pathFor, t, type Locale } from "@/lib/i18n";

// The query string is external store state: reading it through useSearchParams marks the
// component dynamic and breaks prerendering of the static shell. getServerSnapshot returns
// "" so the prerendered link carries only the path.
function useSearch() {
  return useSyncExternalStore(
    (notify) => {
      window.addEventListener("popstate", notify);
      return () => window.removeEventListener("popstate", notify);
    },
    () => window.location.search,
    () => "",
  );
}

// A plain anchor, not a router call: the switch works before hydration, and the proxy
// writes the locale cookie from the destination path (PRD 8.2). usePathname keeps the
// current route, so a case study switches slug-for-slug in both locales.
export function LanguageSwitcher({ locale }: { locale: Locale }) {
  const copy = t(locale);
  const next = otherLocale(locale);
  const href = `${pathFor(next, usePathname())}${useSearch()}`;

  return (
    <Link
      href={href}
      aria-label={copy.languageSwitch}
      className="flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 font-mono text-xs tracking-widest text-text-secondary uppercase no-underline transition-colors hover:border-accent motion-reduce:transition-none"
    >
      <span>{locale}</span>
      <span aria-hidden="true">|</span>
      <span className="text-accent">{next}</span>
    </Link>
  );
}
