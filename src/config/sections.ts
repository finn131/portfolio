import { t, type Locale } from "@/lib/i18n";

// Sections actually rendered on the homepage. Navbar and footer both read this list, so
// a menu entry can never point at a section that does not exist (PRD 4.3). Labels come
// from the locale dictionary so the menu cannot drift from the page content.
export type SectionId = "home" | "about" | "projects" | "skills" | "experience" | "contact";

export const sections: SectionId[] = ["home", "projects", "contact"];

export function sectionLabel(id: SectionId, locale: Locale): string {
  return t(locale).nav[id];
}
