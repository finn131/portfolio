import { NextResponse, type NextRequest } from "next/server";
import { projectBySlug, type ProjectSlug } from "@/content/projects";
import { defaultLocale, isLocale, LOCALE_COOKIE } from "@/lib/i18n";

// "/" resolves to the saved language, defaulting to English (PRD 4.2 and 8.2).
// Declared here rather than as a root page because the root layout lives under [locale].
//
// On a locale-prefixed request the cookie is refreshed from the URL. That keeps the
// language switch a plain link (no client router, no hydration dependency) and makes the
// choice survive a reload or a direct URL entry.
export function proxy(request: NextRequest) {
  const segments = request.nextUrl.pathname.split("/").filter(Boolean);
  const [first, second, third] = segments;

  if (!isLocale(first)) {
    const saved = request.cookies.get(LOCALE_COOKIE)?.value;
    const locale = isLocale(saved) ? saved : defaultLocale;
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}`;
    return NextResponse.redirect(url, 307);
  }

  // Unknown slugs are rejected here. A cached case-study shell answers a miss with 200 on
  // the first render and 404 afterwards, which makes the status code depend on cache state.
  if (second === "projects" && !projectBySlug(third as ProjectSlug)) {
    return NextResponse.rewrite(new URL("/_not-found", request.nextUrl), { status: 404 });
  }

  const response = NextResponse.next();
  if (request.cookies.get(LOCALE_COOKIE)?.value !== first) {
    response.cookies.set(LOCALE_COOKIE, first, {
      path: "/",
      maxAge: 31536000,
      sameSite: "lax",
    });
  }
  return response;
}

// Literal matcher: Next reads this field statically, so it cannot be computed from locales.
export const config = {
  matcher: ["/", "/en", "/id", "/en/:path*", "/id/:path*"],
};
