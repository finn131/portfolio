// Verification is a property of the data, not of the component. Every renderer reads
// through these helpers, so unverified content cannot reach the UI by accident.
// PRD 12: optional fields are handled gracefully, never approximated.

import type { Locale } from "@/lib/i18n";

export type { Locale };

export type Verified<T> = {
  status: "verified" | "draft";
  value: T;
};

// EN and ID are verified independently: approving an English sentence does not approve
// its Indonesian counterpart (PRD 8.4 forbids machine-translating it either).
export type L10n<T> = Record<Locale, Verified<T>>;

export function read<T>(field: Verified<T>): T | undefined {
  return field.status === "verified" ? field.value : undefined;
}

export function readL10n<T>(field: L10n<T>, locale: Locale): T | undefined {
  return read(field[locale]);
}

// Fallback for content that must appear in both locales and where showing the verified
// language is better than showing nothing at all. Used for project descriptions: the
// English text is factual, the Indonesian wording is not approved yet.
export function readL10nWithFallback<T>(
  field: L10n<T>,
  locale: Locale,
): T | undefined {
  return read(field[locale]) ?? read(field[locale === "en" ? "id" : "en"]);
}
