export const locales = ["en", "id"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

// Verified content only. Fields without approved copy are absent, not approximated.
export const ui = {
  en: {
    nav: { home: "Home", projects: "Projects" },
    name: "Eduardus Defino Ananda Hutama",
    tagline: "Building Secure. Engineering Beyond.",
    switchTo: "Bahasa Indonesia",
    skipToContent: "Skip to content",
  },
  id: {
    nav: { home: "Beranda", projects: "Proyek" },
    name: "Eduardus Defino Ananda Hutama",
    tagline: "Building Secure. Engineering Beyond.",
    switchTo: "English",
    skipToContent: "Lewati ke konten",
  },
} as const;

export function t(locale: Locale) {
  return ui[locale];
}
