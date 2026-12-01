import { isLocale, t, type Locale } from "@/lib/i18n";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const raw = (await params).locale;
  const locale: Locale = isLocale(raw) ? raw : "en";
  const copy = t(locale);

  return (
    <main className="flex flex-1 flex-col justify-center px-6 py-24 sm:px-12">
      <h1 className="font-display text-4xl leading-tight tracking-tight sm:text-6xl">
        {copy.name}
      </h1>
      <p className="mt-4 text-lg text-text-secondary sm:text-xl">{copy.tagline}</p>
      <p className="mt-8 max-w-prose text-text-muted">
        {locale === "id"
          ? "Fondasi siap. Hero, About, Projects, dan sisanya menyusul."
          : "Foundation ready. Hero, About, Projects, and the rest follow."}
      </p>
    </main>
  );
}
