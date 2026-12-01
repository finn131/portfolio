# Implementation Roadmap
# Eduardus Defino Ananda Hutama - Personal Portfolio

| Document Information | Details |
|---|---|
| Product Name | Eduardus Defino Ananda Hutama - Personal Portfolio |
| Document Type | Implementation Roadmap |
| Version | 1.0 |
| Source of Truth | `docs/PRD.md` v1.0 |
| Roadmap Window | Tue 1 Dec 2026 - Sun 6 Dec 2026 |
| Release Target | Sun 6 Dec 2026: deploy-only day |
| Working Capacity Assumption | Solo developer, 6-8 hours/day |
| Repository | `https://github.com/finn131/portfolio`, public, created 1 Dec 2026 |
| Branches | `main` production, `dev` daily working branch |
| Deployment | Vercel, subdomain availability checked on D6 |

---

# 1. Summary

Nine PRD phases are compressed into six calendar days. Development is complete by the
end of D5 (5 Dec). D6 performs deployment and production verification only.

Two rules shape the whole schedule:

1. **Optional content is never a development blocker.** Unverified fields are omitted
   from the UI. No placeholder text, no fabricated claims, no disabled dummy CTAs.
2. **Deployment risk is removed on D1.** The repository `finn131/portfolio` exists on
   GitHub from 1 Dec and is imported into Vercel during D1, so the production pipeline
   exists from D2 onward. Preview deployments validate the build on every `dev` push
   instead of on the release day.

Sections that depend on optional content (Skills, Education, Experience, Achievements)
are built as components but rendered only when their content is verified. If they are
not verified by the D5 content freeze, they are hidden from the homepage and navigation
and are added after the v1 release.

---

# 2. Verified Content Baseline

Source: verified by the owner, plus GitHub API lookups on 1 Dec 2026.

## 2.1 Verified and Renderable

| Item | Value |
|---|---|
| Full name | `Eduardus Defino Ananda Hutama` |
| Tagline | `Building Secure. Engineering Beyond.` |
| GitHub profile | `https://github.com/finn131` |
| BuktiKarya profile | `https://buktikarya.id/contributors/eduardus-defino-ananda-hutama` |
| Primary language | English |
| Secondary language | Bahasa Indonesia |
| Homepage section order | Hero, About, Featured Projects, Skills, Experience, Contact, Footer |
| Project detail structure | Ten-section case study (PRD 6.2) |
| Branding direction | Minimalist 3D Cinematic, Graphite & Electric Cyan, dark-only |
| Bilingual requirement | EN + ID on all routes |

## 2.1.1 Repository Facts

| Item | Value |
|---|---|
| Repository | `https://github.com/finn131/portfolio` |
| Visibility | Public from creation |
| Production branch | `main` |
| Working branch | `dev` |
| Commit identity | `Eduardus Defino Ananda Hutama <226067570+finn131@users.noreply.github.com>` |
| Commit email policy | GitHub noreply address, set locally in this repository only |

Because the repository is public from day one:

- Commit messages must not describe private infrastructure details (Atlas Homeserver,
  LabKeu).
- The pending public contact email (PRD 25.2) is never committed to source. `.gitignore`
  covers `.env`, `.env.local`, and `.env.*.local`.
- The outer repository at `~/Documents/workspace` ignores `Project/Portfolio/`, so this
  repository's files cannot leak into an unrelated commit history.

## 2.2 Featured Projects (repository URLs verified)

| Project | Repository | API language | `pushed_at` | Stars | Live demo | Notes |
|---|---|---|---|---:|---|---|
| Atlas Homeserver | `finn131/atlas-homeserver` | Python | 2026-08-27 | 1 | none | not a fork |
| HeavyDesk | `finn131/heavydesk` | TypeScript | 2026-09-18 | 0 | `https://heavydesk.vercel.app` | not a fork |
| LabKeu Pentest | `finn131/labkeu-pentest-report` | HTML | 2026-10-06 | 0 | none | not a fork |
| Cybercode | `finn131/cybercode` | TypeScript | 2026-10-09 | 1 | `https://opencode.ai` (upstream) | **fork of `anomalyco/opencode`**, MIT, default branch `dev`, created 2026-09-30 |

Cybercode fork evidence captured on 1 Dec 2026: 18 commits authored by `finn131` within
the most recent 100 commits on `dev`, including the fork rename, agent graph and
lifecycle tools, headless `exec` command, container sandbox for the bash tool, and CLI
and config fixes. This evidence anchors the attribution rules in 2.4.

## 2.3 Draft and Pending Content

**Draft (slot designed, final copy not approved)**

- Hero introduction, personal first-person POV.
- About Me: personal journey, engineering mindset, career direction.

**Pending (no approved content yet)**

- Skills and Technologies list.
- Education details.
- Experience details.
- Certificates and courses.
- Achievements and competitions.
- LinkedIn URL.
- Public email address.
- Per-project descriptions, overviews, categories, technology stacks.
- Project screenshots and architecture diagrams.

Personal information that appeared in earlier conversation is **not** treated as public
portfolio content. Only information explicitly approved here or later by the owner is
published.

## 2.4 Cybercode Attribution Rules (release-blocking for that page)

- The page must state that Cybercode is a fork of `anomalyco/opencode`.
- Upstream attribution must link to the upstream repository and its license.
- Own work is described only from verified commits authored by `finn131`.
- Upstream features must never be presented as original work.
- Contribution scope is listed from commit evidence, not from memory or inference.
- If commit-level verification is not completed, the page renders name, category,
  repository link, fork attribution, and the technology metadata returned by the API, and
  omits the claims it cannot support.

## 2.5 LabKeu Redaction Rule

The published repository description contains internal lab addresses. PRD 16.3 and PRD
implementation note 4 forbid exposing private infrastructure details.

- Redact IP addresses and host-specific identifiers from any portfolio copy or screenshot.
- Use abstract network topology in diagrams instead of real addresses.
- State clearly that the lab is an authorized, isolated VirtualBox lab with fictitious data.

---

# 3. Content Model and Omission Rules

Verification status is stored per field and per locale. EN verified does not imply ID
verified.

```ts
// src/types/content.ts
type Verified<T> = { status: 'verified' | 'draft'; value: T };
type L10n<T> = { en: Verified<T>; id: Verified<T> };

// ponytail: two states only. Upgrade path: add `pending_source` if a field ever needs
// to record where approval is waiting.
```

Render rules, enforced in the renderer, not per component:

| Condition | Behavior |
|---|---|
| Field `status: 'draft'` | Field is omitted entirely |
| Section has no verified content | Section is skipped in the DOM and removed from navigation |
| `repository` missing | Repository CTA is not rendered |
| `demoUrl` missing | Demo CTA is not rendered (Atlas, LabKeu, Cybercode render none) |
| Contact entry unverified | That entry is omitted; GitHub and BuktiKarya always render |
| Screenshot or diagram missing | Block is skipped, no empty frame, no broken image |
| GitHub metadata unavailable | Last known good value, otherwise the metadata row is hidden |

Prohibited: `TBA`, lorem ipsum, `Coming soon`, skeleton cards standing in for missing
content, invented metrics, invented skill levels.

## 3.1 Content Freeze

**Deadline: Sat 5 Dec 2026, 12:00 WIB.**

Required verified (EN and ID separately) for v1 to ship:

- Personal profile fields used by Hero, About, Footer (name, tagline, contact links).
- The four featured projects: `slug`, `name`, `category`, short `description`
  (EN and ID), `technologies`, `repository`.
- Cybercode fork attribution text.

Not required for v1; hidden if missing:

- Skills and Technologies section.
- Education, Experience, Certificates, Courses, Achievements section.
- Project `overview`, `problem`, `objectives`, `architecture`, `developmentProcess`,
  `challenges`, `outcomes` narrative blocks.
- Project screenshots and diagrams.
- Hero and About long-form copy (short verified statement is sufficient).

Late content after the freeze ships as a follow-up commit. It does not move the release date.

---

# 4. Locked Technical Stack

No library is added outside this list (PRD 11.1, PRD 26 note 7).

| Purpose | Choice |
|---|---|
| Framework | Next.js (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 (`@theme`, no `tailwind.config.js`) |
| 3D | Three.js + `@react-three/fiber` + `@react-three/drei` |
| Animation | `motion` (scroll reveal, transitions) |
| Icons | `lucide-react` |
| Unit/integration tests | `vitest` |
| E2E tests | `@playwright/test` |
| Deployment | Vercel |

3D decision: the hero object is composed from primitives in code (icosahedron shell,
wireframe node network, metallic and glass materials, cyan emissive, drei environment).
No bespoke model file, no asset pipeline. One static WebP render of that composition is
produced for mobile, low-end devices, and the WebGL fallback.

GitHub access: unauthenticated requests return HTTP 200 for all four repositories, so
`GITHUB_TOKEN` is optional. It stays in `.env.example` and is added on Vercel only if the
60 requests/hour anonymous limit ever becomes a constraint.

## 4.1 Branch and Commit Flow

| Activity | Branch | Vercel effect |
|---|---|---|
| Daily task work, commit per completed block | `dev` | Preview deployment per push |
| End of day, after that day's exit gate passes | merge `dev` into `main` | Production deployment |
| 6 Dec | merge and tag `v1.0.0` on `main` | Final production URL |

`main` is expected to stay buildable and non-broken at all times. A day whose exit gate
fails is fixed on `dev` before merging, or the merge is skipped; skipping a merge never
delays the release date.

Commit convention: Conventional Commits.

| Type | Use |
|---|---|
| `chore` | tooling, configuration, scaffolding |
| `feat` | a section, route, component, or integration |
| `fix` | correcting existing behavior |
| `content` | verified content added or updated |
| `test` | tests added or changed |
| `docs` | PRD, roadmap, README |

Cut-list applications (section 7) are recorded in the commit message of the commit that
applies the cut, naming the cut number and the reason.

Vercel configuration imported on D1:

| Setting | Value |
|---|---|
| Repository | `finn131/portfolio` |
| Production branch | `main` |
| Development branch | `dev` |
| Project name | provisional `eduardus-defino`, finalized on D6 |

---

# 5. Day Plan

## D1 - Tue 1 Dec 2026 - Foundation + pipeline (Phase 1) - ~4.5h remaining

| # | Task | Est |
|---|---|---:|
| 1 | ~~Repository setup~~ **Done 1 Dec**: `finn131/portfolio` created public, `main` and `dev` pushed, `.gitignore` for Next.js, PRD, roadmap, and README committed | - |
| 2 | `create-next-app` with TypeScript and Tailwind CSS v4, App Router | 1h |
| 3 | Directory layout per PRD 11.3, created only as needed | 0.5h |
| 4 | Design tokens in `@theme` (PRD 3.2 palette), typography via `next/font` (Geist + Space Grotesk) | 1h |
| 5 | `src/app/[locale]/` skeleton, `generateStaticParams` for `en` and `id`, `/` redirect to `/en`, middleware for locale normalisation, unknown locale to 404 | 1h |
| 6 | `.env.example` with `GITHUB_TOKEN` and `NEXT_PUBLIC_SITE_URL`, secrets policy documented | 0.25h |
| 7 | **Import the repository into Vercel with provisional project name `eduardus-defino`, confirm preview deployment builds and serves** | 1h |
| 8 | Baseline `next build` clean, commit, Vercel preview URL recorded | 0.25h |

Exit gate D1:
- [ ] Vercel preview URL returns the scaffolded homepage in both locales.
- [ ] `/`, `/en`, `/id`, `/en/projects/x` (unbuilt) all resolve without a 500.
- [ ] Production pipeline exists before any feature work starts.

## D2 - Wed 2 Dec 2026 - Brand, design system, navigation, i18n (Phase 2) - 7.5h

| # | Task | Est |
|---|---|---:|
| 1 | Abstract ED fusion monogram as inline SVG, favicon set, loading indicator mark | 1.5h |
| 2 | UI primitives: `Button`, `Card`, `Section`, `SectionHeading`, `Tag`, `LinkIcon` | 1.5h |
| 3 | Floating transparent navbar with subtle scroll-state change, desktop layout | 1h |
| 4 | Cinematic overlay menu (desktop) and compact touch sheet menu (mobile), no hover-only paths | 1.5h |
| 5 | i18n dictionaries, `EN \| ID` switcher, cookie persistence, equivalent-path preservation, no full reload | 1.5h |
| 6 | Cybercode attribution verification pass: record authored commits, draft attribution wording, redact LabKeu internal addresses from planned copy | 1h |
| 7 | Contact component rendering GitHub and BuktiKarya now, omitting LinkedIn and email until verified | 0.25h |

Exit gate D2:
- [ ] Monogram legible at 16px, 32px, favicon size.
- [ ] Language switch preserves the current page on homepage and on any route.
- [ ] Full keyboard navigation through navbar and menu, visible focus rings.
- [ ] Mobile menu operable without hover.
- [ ] Cybercode fork status and commit evidence recorded in `src/content/projects/`.

## D3 - Thu 3 Dec 2026 - Homepage sections + GitHub integration (Phase 3 + Phase 6) - 7h

| # | Task | Est |
|---|---|---:|
| 1 | Content model and per-locale `Verified` types, content files in `src/content/en`, `src/content/id`, `src/content/projects` | 1h |
| 2 | Hero, About, Featured Projects, Contact, Footer rendered with verified content; Skills and Experience wired behind the omission rule | 3h |
| 3 | `src/lib/github`: server-side fetch of the four repositories, `revalidate: 21600`, last-known-good fallback, no token leakage to the client | 1.5h |
| 4 | Deterministic ordering: primary `pushed_at` descending, tie-break by slug, curated manual order as configured fallback | 0.5h |
| 5 | Failure simulation: API down, repo missing, rate limited, malformed payload; content still renders, navigation unaffected | 0.5h |
| 6 | Commit, Vercel preview check on both locales | 0.5h |

Ordering decision to record in `src/config`: with real metadata, `pushed_at` descending
yields Cybercode, LabKeu, HeavyDesk, Atlas. For v1 the curated order Atlas, HeavyDesk,
LabKeu, Cybercode is used so the fork is not positioned as the newest flagship, while the
dynamic strategy stays switchable through configuration without touching content (PRD 5.3).

Exit gate D3:
- [ ] Exactly four featured projects render on the homepage in both locales.
- [ ] Only HeavyDesk renders a demo CTA.
- [ ] Skills and Experience are absent from DOM and navigation when unverified.
- [ ] Injected GitHub failure does not break any route (logged, not surfaced).

## D4 - Fri 4 Dec 2026 - 3D, motion, adaptive rendering, fallback (Phase 4) - 7h

| # | Task | Est |
|---|---|---:|
| 1 | 3D hero from primitives: geometric shell, digital core, node network, metallic and glass materials, cyan emissive lighting | 2.5h |
| 2 | Dynamic import with `ssr: false`, mount only after main content is painted | 0.5h |
| 3 | Adaptive tiers: desktop full, tablet reduced, mobile static or simplified, low-end reduced DPR and particle count | 1h |
| 4 | WebGL capability detection plus init-failure fallback to the static WebP render, single attempt, no retry loop | 1h |
| 5 | `prefers-reduced-motion`: no parallax, no large camera movement, static alternatives | 0.75h |
| 6 | Scroll-triggered section reveals, hover feedback on project cards and social links, magnetic buttons on `pointer: fine` only | 1h |
| 7 | Performance pass: LCP on homepage, 3D must not delay text, budget check against PRD 14.3 | 0.75h |

Hard cut: if the 3D composition is not acceptable by 15:00 on D4, ship the static render
everywhere and keep the interactive version as a post-v1 item (PRD 5.1 and 10.2 allow a
static fallback). This decision is taken at 15:00 and not revisited.

Exit gate D4:
- [ ] Homepage text is readable before any 3D asset loads.
- [ ] WebGL disabled: full content, full navigation, no error state.
- [ ] Reduced motion enabled: no large animation, identical information hierarchy.
- [ ] Mobile shows the simplified profile and no hover-dependent control.

## D5 - Sat 5 Dec 2026 - Case studies, SEO, security, QA freeze (Phase 5 + 7 + 8) - 8h

Three tracks run in parallel. 12:00 WIB content freeze. Main branch frozen at end of day.

**Track A - project case studies**

| # | Task | Est |
|---|---|---:|
| 1 | `src/app/[locale]/projects/[slug]/page.tsx` template covering the ten PRD 6.2 sections, all optional sections skippable | 1.5h |
| 2 | `generateStaticParams` for four slugs in both locales, Next Project navigation, cinematic transition that survives browser back and forward and direct URL access | 1h |
| 3 | Populate verified content for all four projects, including Cybercode fork attribution and LabKeu redaction | 0.5h |

**Track B - SEO, security, error pages**

| # | Task | Est |
|---|---|---:|
| 1 | Per-route metadata, unique titles and descriptions, canonical URLs, `hreflang` for `en` and `id`, localized Open Graph | 1h |
| 2 | `sitemap.xml`, `robots.txt`, Schema.org `Person`, `WebSite`, `SoftwareSourceCode` limited to accurate content | 0.5h |
| 3 | Security headers in `next.config.ts`: CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`; CSP verified against the actual assets used | 0.5h |
| 4 | Branded 404 and 500 pages, functional without WebGL | 0.5h |

**Track C - testing and optimization**

| # | Task | Est |
|---|---|---:|
| 1 | `vitest` for project sorting, locale utilities, content validation, metadata formatting | 1h |
| 2 | `@playwright/test` for the critical journeys: homepage, section navigation, open a project, project-to-project, language switch, back and forward, external links, mobile viewport, no-WebGL, reduced motion | 1h |
| 3 | Accessibility: axe scan plus manual keyboard pass, focus visibility, heading order, contrast against PRD 3.2 tokens | 0.5h |
| 4 | Lighthouse on homepage and one project page, close the gate numbers in 6.1 | 0.5h |

Exit gate D5 (release candidate):
- [ ] Four project pages exist in both locales, direct URL and refresh work.
- [ ] No unverified field is visible anywhere in the build.
- [ ] Security headers present on production-mode responses.
- [ ] `next build` and all tests pass on the frozen commit.
- [ ] Lighthouse meets 6.1 or each miss is written into 8. Risk Register with a decision.

## D6 - Sun 6 Dec 2026 - Deploy only (Phase 9) - 3.5h plus buffer

No feature development. No refactors. Fix-only changes, each one commit and re-verified.

| # | Task | Est |
|---|---|---:|
| 1 | Configure Vercel environment variables: `GITHUB_TOKEN` (optional, server-side only), `NEXT_PUBLIC_SITE_URL` with the final URL | 0.5h |
| 2 | Check availability of `eduardus-defino.vercel.app`; rename the Vercel project if unavailable; alternates in order: `eduardusdefino`, `defino-portfolio`, `eduardus-defino-ananda` | 0.5h |
| 3 | Promote the frozen `main` commit to production deployment | 0.25h |
| 4 | Verify HTTPS, redirects, security headers on the live production response | 0.5h |
| 5 | Production smoke: `/` to `/en`, `/id`, all four project pages in both locales, language switch persistence, external links, 404 and 500, `sitemap.xml` and `robots.txt` reachable | 1h |
| 6 | Lighthouse against production URL, homepage and one project page | 0.5h |
| 7 | Git tag `v1.0.0`, update PRD 26 Open Questions with remaining pending content, publish production URL | 0.25h |

Remaining time is buffer for the fixes found in 4 to 6.

---

# 6. Acceptance Gates

## 6.1 Performance targets (PRD 14.3)

| Metric | Target |
|---|---:|
| Lighthouse Performance | >= 85 |
| Lighthouse Accessibility | >= 90 |
| Lighthouse SEO | >= 90 |
| LCP | <= 2.5s |
| CLS | <= 0.1 |
| INP | <= 200ms |

## 6.2 PRD acceptance criteria status by design

| PRD item | Status at v1 |
|---|---|
| 23.1 branding, palette, dark-only, typography | Met |
| 23.1 abstract ED identity | Met via inline SVG monogram |
| 23.2 Hero, About, Projects, Contact, Footer | Met with verified copy only |
| 23.2 Skills section | Deferred if unverified at freeze, by owner decision |
| 23.2 Experience and Achievements section | Deferred if unverified at freeze, by owner decision |
| 23.3 four project pages, ten-section structure | Met, optional sections skipped |
| 23.3 factually verified content | Met for verified fields; unverified fields absent |
| 23.4 locale routing, switcher, persistence, localized metadata | Met |
| 23.5 3D, WebGL fallback, reduced motion, touch behavior | Met |
| 23.6 GitHub metadata, caching, failure handling, secrets | Met |
| 23.7 quality gates | Measured on D5 and D6 |
| 23.8 deployment | Met on D6 |
| 25.x pending personal and project content | Tracked in 8. Risk Register, resolved post-v1 |

---

# 7. Cut List

Applied in order when the schedule slips. Each cut is recorded in the commit message.

1. Per-project Open Graph images, use one branded homepage OG image.
2. Magnetic button effect.
3. Cinematic overlay menu, use the compact sheet menu on all viewports.
4. Per-project transitions, use fade only.
5. Architecture diagrams, keep at most one (Atlas Homeserver).
6. Interactive 3D hero, use the static WebP render everywhere.
7. E2E suite, keep unit tests for sorting, locale utilities, and content validation plus the five most critical journeys.

Never cut: keyboard accessibility, contrast, reduced-motion support, WebGL fallback,
GitHub failure handling, security headers, locale routing, verified-content omission rules.

---

# 8. Risk Register

| Risk | Impact | Mitigation | Trigger and action |
|---|---|---|---|
| 3D composition takes longer than planned | D4 overrun, LCP risk | Primitive-based composition, single static render as designed fallback | 15:00 D4: switch to static render, cut 6 |
| Pending personal content never arrives | Skills, Education, Experience sections absent from v1 | Omission rule keeps the site complete without them | D5 12:00 freeze: hide sections from homepage and navigation, log in PRD 26 |
| Project narrative fields unfinished | Case studies render only hero, overview, stack, links | Ten-section template skips unverified sections | D5 freeze: omit, add post-v1 as content-only commits |
| Cybercode attribution unverifiable at build time | Credibility risk on a featured page | Commit-level evidence recorded on D2; page renders attribution only | If evidence missing: render fork statement and links only |
| LabKeu internal addresses leak into copy or screenshots | Violates PRD 16.3 | Redaction pass on D2, abstract diagrams | Any address found in a build blocks the release until removed |
| Vercel build failure discovered late | Release day blocked | Pipeline validated from D1, preview deploy per commit | Build breaks on any day: fix same day before new features |
| Subdomain unavailable | Production URL changed late | Provisional project name from D1, rename on D6, three alternates queued | D6 step 2 |
| GitHub anonymous rate limit | Metadata hidden | Six-hour revalidate across four repositories is far below the limit; optional `GITHUB_TOKEN` | Add server-side token on Vercel only |
| Motion causes INP regressions | 23.7 miss | Reduced-motion and pointer-media gating, D5 measurement | INP > 200ms: cut 3 and 4 |
| Scope creep from future ideas | Schedule slip | PRD 22 features explicitly excluded from v1 | Any request outside PRD 1.5 goals is deferred post-v1 |

---

# 9. Phase Traceability

| PRD 24 phase | Day | Deliverable |
|---|---|---|
| Phase 1 Foundation | D1 | Working foundation plus live Vercel preview pipeline |
| Phase 2 Brand Identity and Visual System | D2 | Design system, monogram, navigation, i18n |
| Phase 3 Homepage Development | D3 | Complete homepage with verified content |
| Phase 6 GitHub Integration | D3 | Metadata fetch, cache, ordering, failure handling |
| Phase 4 3D and Interaction | D4 | Cinematic experience with adaptive tiers and fallback |
| Phase 5 Project Case Studies | D5 Track A | Four project pages, ten-section template |
| Phase 7 SEO, Accessibility, Security | D5 Track B | Metadata, sitemap, robots, headers, error pages |
| Phase 8 Testing and Optimization | D5 Track C | Verified release candidate, main frozen |
| Phase 9 Deployment | D6 | Public portfolio website |

---

# 10. Post-v1 Backlog

Added after 6 Dec, content-only or low-risk commits:

- Verified skills and technologies section.
- Education, experience, certificates, courses, achievements timeline.
- LinkedIn URL and public email in the contact section.
- Long-form Hero and About copy in EN and ID.
- Project narratives for the remaining case study sections.
- Screenshots and architecture diagrams, LabKeu content redacted.
- Per-project Open Graph images.
- Interactive 3D hero if it was cut on D4.
- Custom domain (PRD 22).

**End of Document.**
