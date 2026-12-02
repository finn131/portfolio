// External destinations (PRD 5.6). null means the value is still pending in PRD 25.2,
// and the entry is omitted from the UI rather than rendered as a dead button.
export type ContactLink = {
  id: "github" | "buktikarya" | "linkedin" | "email";
  label: string;
  href: string | null;
};

export const contactLinks: ContactLink[] = [
  { id: "github", label: "GitHub", href: "https://github.com/finn131" },
  {
    id: "buktikarya",
    label: "BuktiKarya",
    href: "https://buktikarya.id/contributors/eduardus-defino-ananda-hutama",
  },
  { id: "linkedin", label: "LinkedIn", href: null },
  { id: "email", label: "Email", href: null },
];

export function visibleContactLinks(): Array<ContactLink & { href: string }> {
  return contactLinks.filter(
    (link): link is ContactLink & { href: string } => link.href !== null,
  );
}
