export const locales = ["en", "id"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";

export const LOCALE_COOKIE = "locale";

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "id";
}

export function otherLocale(locale: Locale): Locale {
  return locale === "en" ? "id" : "en";
}

// "/id/projects/heavydesk" + "en" -> "/en/projects/heavydesk" (PRD 8.3).
export function pathFor(locale: Locale, path: string): string {
  const route = path.split(/[?#]/)[0];
  const suffix = path.slice(route.length);
  const segments = route.split("/").filter(Boolean);

  if (isLocale(segments[0])) segments[0] = locale;
  else segments.unshift(locale);

  return `/${segments.join("/")}${suffix}`;
}

const dictionaries = {
  en: {
    name: "Eduardus Defino Ananda Hutama",
    tagline: "Building Secure. Engineering Beyond.",
    skipToContent: "Skip to content",
    mainNav: "Main",
    footerNav: "Footer",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    languageSwitch: "Switch language to Bahasa Indonesia",
    backToTop: "Back to top",
    rights: "All rights reserved.",
    nav: {
      home: "Home",
      about: "About",
      projects: "Projects",
      skills: "Skills",
      experience: "Experience",
      contact: "Contact",
    },
    cta: {
      explorePortfolio: "Explore portfolio",
      contact: "Contact",
      caseStudy: "View case study",
      liveDemo: "Live demo",
      nextProject: "Next project",
    },
    contactIntro:
      "Reach out directly. No form and no tracking: the links below are the shortest path.",
    projectsIntro:
      "Four selected projects. Each one has a case study covering the problem, the decisions, and the outcome.",
    eyebrow: { projects: "Selected work", contact: "Direct connection" },
  },
  id: {
    name: "Eduardus Defino Ananda Hutama",
    tagline: "Building Secure. Engineering Beyond.",
    skipToContent: "Lewati ke konten",
    mainNav: "Utama",
    footerNav: "Footer",
    openMenu: "Buka menu",
    closeMenu: "Tutup menu",
    languageSwitch: "Ganti bahasa ke English",
    backToTop: "Kembali ke atas",
    rights: "Semua hak dilindungi.",
    nav: {
      home: "Beranda",
      about: "Tentang",
      projects: "Proyek",
      skills: "Keahlian",
      experience: "Pengalaman",
      contact: "Kontak",
    },
    cta: {
      explorePortfolio: "Jelajahi portofolio",
      contact: "Kontak",
      caseStudy: "Lihat studi kasus",
      liveDemo: "Demo langsung",
      nextProject: "Proyek berikutnya",
    },
    contactIntro:
      "Hubungi langsung. Tanpa form dan tanpa pelacakan: tautan di bawah adalah jalan tercepat.",
    projectsIntro:
      "Empat proyek pilihan. Masing-masing punya studi kasus berisi masalah, keputusan, dan hasilnya.",
    eyebrow: { projects: "Karya pilihan", contact: "Kontak langsung" },
  },
} as const;

export type Copy = (typeof dictionaries)[Locale];

export function t(locale: Locale): Copy {
  return dictionaries[locale];
}
