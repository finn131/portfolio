import type { Metadata } from "next";
import Link from "next/link";
import { getAllPosts } from "@/content/blog";
import { isLocale, siteUrl, t, type Locale } from "@/lib/i18n";

export function generateStaticParams() {
  return ["en", "id"].map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const raw = (await params).locale;
  const locale: Locale = isLocale(raw) ? raw : "en";
  const copy = t(locale);
  const title = `${copy.nav.blog} · ${copy.name}`;
  const description =
    locale === "en"
      ? "Technical writing on security, data and infrastructure."
      : "Tulisan teknis tentang keamanan, data, dan infrastruktur.";
  return {
    title,
    description,
    alternates: {
      canonical: siteUrl(`/${locale}/blog`),
      languages: {
        en: siteUrl("/en/blog"),
        id: siteUrl("/id/blog"),
        "x-default": siteUrl("/en/blog"),
      },
    },
    openGraph: { title, description, url: siteUrl(`/${locale}/blog`), type: "website" },
    twitter: { card: "summary", title, description },
  };
}

export default async function BlogIndexPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const raw = (await params).locale;
  const locale: Locale = isLocale(raw) ? raw : "en";
  const copy = t(locale);
  const posts = getAllPosts();

  return (
    <section className="scroll-mt-24 px-6 pt-32 pb-20 sm:px-12 sm:pb-24">
      <header className="mb-12 flex max-w-3xl flex-col gap-3">
        <span className="font-mono text-xs tracking-widest text-accent uppercase">
          {locale === "en" ? "Writing" : "Tulisan"}
        </span>
        <h1 className="font-display text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.05] tracking-tight">
          {copy.nav.blog}
        </h1>
        <p className="max-w-prose text-text-secondary">
          {locale === "en"
            ? "Technical writing on security, data and infrastructure."
            : "Tulisan teknis tentang keamanan, data, dan infrastruktur."}
        </p>
      </header>

      {posts.length === 0 ? (
        <p className="text-text-secondary">
          {locale === "en" ? "No posts yet." : "Belum ada tulisan."}
        </p>
      ) : (
        <ul className="border-b border-line">
          {posts.map((post) => (
            <li key={post.slug} className="border-t border-line">
              <article className="group flex flex-col gap-3 py-8">
                <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-text-muted">
                  <time dateTime={post.date}>{post.date}</time>
                  <span aria-hidden="true">·</span>
                  <span>
                    {locale === "en"
                      ? `${post.readingMinutes} min read`
                      : `${post.readingMinutes} menit baca`}
                  </span>
                  {post.category ? (
                    <span className="text-accent">{post.category}</span>
                  ) : null}
                  {/* The post is Indonesian; on /en the list says so instead of pretending
                      the article is English. */}
                  {locale === "en" ? (
                    <span className="rounded-full border border-line px-2 py-0.5 text-[0.65rem] tracking-widest uppercase">
                      ID
                    </span>
                  ) : null}
                </div>
                <h2 className="font-display text-2xl leading-tight tracking-tight sm:text-3xl">
                  <Link
                    href={`/${locale}/blog/${post.slug}`}
                    className="no-underline transition-colors duration-200 motion-reduce:transition-none group-hover:text-accent"
                  >
                    {post.title}
                  </Link>
                </h2>
                <p className="max-w-prose text-text-secondary">{post.description}</p>
                <div className="flex flex-wrap gap-2">
                  {post.tags.slice(0, 4).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs text-text-secondary"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
