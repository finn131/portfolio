"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Monogram } from "@/components/brand/monogram";
import { isLocale, t, type Locale } from "@/lib/i18n";

// The root 404 and 500 live outside [locale], so the locale comes from the URL the visitor
// requested: /id/... reads Indonesian and returns to /id, anything else to /en.
function useUrlLocale(): Locale {
  return useSyncExternalStore(
    () => () => {},
    () => {
      const [first] = window.location.pathname.split("/").filter(Boolean);
      return isLocale(first) ? first : "en";
    },
    () => "en",
  );
}

export function ErrorView({
  status,
  reset,
}: {
  status: 404 | 500;
  reset?: () => void;
}) {
  const locale = useUrlLocale();
  const copy = t(locale).errors;

  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <Monogram className="h-12 w-12 text-silver" />
      <p className="mt-6 font-mono text-sm tracking-widest text-accent uppercase">{status}</p>
      <h1 className="mt-3 font-display text-3xl tracking-tight sm:text-4xl">
        {status === 404 ? copy.notFoundTitle : copy.serverErrorTitle}
      </h1>
      <p className="mt-3 max-w-prose text-text-secondary">
        {status === 404 ? copy.notFoundBody : copy.serverErrorBody}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {reset ? (
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-2 rounded-full border border-accent bg-accent px-5 py-2.5 text-sm font-medium text-bg hover:bg-[#33e2ff]"
          >
            {copy.tryAgain}
          </button>
        ) : null}
        <Link
          href={`/${locale}`}
          className="inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-sm font-medium text-text no-underline hover:border-silver hover:bg-surface"
        >
          {copy.backToHome}
        </Link>
      </div>
    </main>
  );
}
