"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  LOCALE_COOKIE,
  otherLocale,
  pathFor,
  t,
  type Locale,
} from "@/lib/i18n";

// Sets the locale cookie, then moves to the equivalent path. router.replace keeps
// browser back and forward intact instead of stacking one entry per switch.
export function LanguageSwitcher({ locale }: { locale: Locale }) {
  const router = useRouter();
  const pathname = usePathname();
  const copy = t(locale);
  const next = otherLocale(locale);

  return (
    <button
      type="button"
      aria-label={copy.languageSwitch}
      onClick={() => {
        document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        router.replace(pathFor(next, pathname));
      }}
      className="flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 font-mono text-xs tracking-widest uppercase transition-colors hover:border-accent motion-reduce:transition-none"
    >
      <span className="text-text-muted">{locale}</span>
      <span aria-hidden="true" className="text-text-muted">
        |
      </span>
      <span className="text-accent">{next}</span>
    </button>
  );
}
