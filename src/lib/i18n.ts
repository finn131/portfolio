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

// Absolute URL for canonical, OG, sitemap, and JSON-LD. NEXT_PUBLIC_SITE_URL is set on
// Vercel (D1); the fallback keeps local builds self-consistent.
export function siteUrl(path = "/"): string {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "https://eduardus-defino.vercel.app";
  return `${base.replace(/\/$/, "")}${path}`;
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
      blog: "Blog",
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
    sections: {
      overview: "Overview",
      problem: "Problem & Objectives",
      architecture: "Architecture & System Design",
      development: "Development Process",
      challenges: "Challenges & Solutions",
      results: "Results & Outcomes",
      techstack: "Tech Stack",
      links: "Project Links",
    },
    errors: {
      notFoundTitle: "Page not found",
      notFoundBody: "The page you are looking for does not exist or has moved.",
      serverErrorTitle: "Something went wrong",
      serverErrorBody:
        "An unexpected error occurred. You can try again, or go back to the home page.",
      tryAgain: "Try again",
      backToHome: "Back to home",
    },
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
      blog: "Blog",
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
    sections: {
      overview: "Ringkasan",
      problem: "Masalah & Tujuan",
      architecture: "Arsitektur & Desain Sistem",
      development: "Proses Pengembangan",
      challenges: "Tantangan & Solusi",
      results: "Hasil & Dampak",
      techstack: "Teknologi",
      links: "Tautan Proyek",
    },
    errors: {
      notFoundTitle: "Halaman tidak ditemukan",
      notFoundBody: "Halaman yang kamu cari tidak ada atau sudah pindah.",
      serverErrorTitle: "Terjadi kesalahan",
      serverErrorBody:
        "Ada masalah yang tidak terduga. Coba lagi, atau kembali ke halaman utama.",
      tryAgain: "Coba lagi",
      backToHome: "Kembali ke beranda",
    },
  },
} as const;

export type Copy = (typeof dictionaries)[Locale];

export function t(locale: Locale): Copy {
  return dictionaries[locale];
}
