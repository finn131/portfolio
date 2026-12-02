import {
  BookOpenIcon,
  GitHubIcon,
  LinkedinIcon,
  MailIcon,
} from "@/components/ui/icons";
import { visibleContactLinks } from "@/config/links";

function Icon({ id, className }: { id: string; className: string }) {
  if (id === "github") return <GitHubIcon className={className} />;
  if (id === "buktikarya") return <BookOpenIcon className={className} />;
  if (id === "linkedin") return <LinkedinIcon className={className} />;
  return <MailIcon className={className} />;
}

// Only verified destinations render (PRD 25.2). Unverified entries are omitted rather
// than shown as dead buttons (PRD 6.2 rule 9).
export function ContactLinks({ size = "md" }: { size?: "md" | "lg" }) {
  const icon = size === "lg" ? "h-5 w-5" : "h-4 w-4";

  return (
    <ul className="flex flex-wrap items-center gap-3">
      {visibleContactLinks().map((link) => (
        <li key={link.id}>
          <a
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm text-text-secondary transition-colors hover:border-accent hover:text-accent motion-reduce:transition-none"
          >
            <Icon id={link.id} className={icon} />
            {link.label}
          </a>
        </li>
      ))}
    </ul>
  );
}
