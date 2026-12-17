import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllPosts, getPost, renderPost, type BlogBlock } from "@/content/blog";
import { isLocale, siteUrl, t, type Locale } from "@/lib/i18n";

export function generateStaticParams() {
  return ["en", "id"].flatMap((locale) =>
    getAllPosts().map((post) => ({ locale, slug: post.slug })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: raw, slug } = await params;
  const locale: Locale = isLocale(raw) ? raw : "en";
  const post = getPost(slug);
  if (!post) return {};
  const path = `/${locale}/blog/${post.slug}`;
  return {
    title: `${post.title} · ${t(locale).name}`,
    description: post.description,
    alternates: {
      canonical: siteUrl(path),
      languages: {
        en: siteUrl(`/en/blog/${post.slug}`),
        id: siteUrl(`/id/blog/${post.slug}`),
        "x-default": siteUrl(`/en/blog/${post.slug}`),
      },
    },
    openGraph: {
      title: post.title,
      description: post.description,
      url: siteUrl(path),
      type: "article",
      locale,
      siteName: t(locale).name,
      publishedTime: post.date,
      tags: post.tags,
    },
    twitter: { card: "summary", title: post.title, description: post.description },
  };
}

function articleJsonLd(post: NonNullable<ReturnType<typeof getPost>>, url: string) {
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    inLanguage: "id",
    url,
    author: { "@type": "Person", name: "Eduardus Defino Ananda Hutama" },
  };
}

function Blocks({ blocks }: { blocks: BlogBlock[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        if (b.type === "markdown") {
          return <div key={i} className="prose-blog" dangerouslySetInnerHTML={{ __html: b.html }} />;
        }
        if (b.type === "callout") {
          return (
            <aside key={i} className="blog-callout">
              {b.title ? <p className="blog-callout__title">{b.title}</p> : null}
              <div className="prose-blog" dangerouslySetInnerHTML={{ __html: b.html }} />
            </aside>
          );
        }
        return (
          <div key={i} className="blog-cards">
            {b.items.map((it, j) => (
              <div key={j} className="blog-card">
                {it.title ? <p className="blog-card__title">{it.title}</p> : null}
                <div className="prose-blog" dangerouslySetInnerHTML={{ __html: it.html }} />
              </div>
            ))}
          </div>
        );
      })}
    </>
  );
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: raw, slug } = await params;
  const locale: Locale = isLocale(raw) ? raw : "en";
  const post = getPost(slug);
  if (!post) notFound();

  const blocks = await renderPost(post.body);
  const copy = t(locale);

  return (
    <article className="scroll-mt-24 px-6 pt-32 pb-20 sm:px-12 sm:pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(articleJsonLd(post, siteUrl(`/${locale}/blog/${post.slug}`))),
        }}
      />

      <header className="mb-12 flex max-w-3xl flex-col gap-4">
        <Link
          href={`/${locale}/blog`}
          className="font-mono text-xs tracking-widest text-text-muted uppercase no-underline transition-colors hover:text-accent motion-reduce:transition-none"
        >
          ← {copy.nav.blog}
        </Link>
        <h1 className="font-display text-[clamp(2rem,4.5vw,3.25rem)] leading-[1.08] tracking-tight text-balance">
          {post.title}
        </h1>
        <p className="max-w-prose text-lg text-text-secondary">{post.description}</p>
        <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-text-muted">
          <time dateTime={post.date}>{post.date}</time>
          <span aria-hidden="true">·</span>
          <span>
            {locale === "en"
              ? `${post.readingMinutes} min read`
              : `${post.readingMinutes} menit baca`}
          </span>
          {post.category ? <span className="text-accent">{post.category}</span> : null}
          {locale === "en" ? (
            <span className="rounded-full border border-line px-2 py-0.5 text-[0.65rem] tracking-widest uppercase">
              ID
            </span>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {post.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-line bg-surface-raised px-2.5 py-1 font-mono text-xs text-text-secondary"
            >
              {tag}
            </span>
          ))}
        </div>
      </header>

      <div className="max-w-3xl">
        <Blocks blocks={blocks} />
      </div>
    </article>
  );
}
