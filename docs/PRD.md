# Product Requirements Document (PRD)
# Eduardus Defino Ananda Hutama - Personal Portfolio

| Document Information | Details |
|---|---|
| Product Name | Eduardus Defino Ananda Hutama - Personal Portfolio |
| Document Type | Product Requirements Document |
| Version | 1.0 |
| Status | Ready for Development Planning |
| Primary Platform | Web |
| Deployment | Vercel |
| Initial Domain | `*.vercel.app` (TBD) |
| Primary Language | English |
| Secondary Language | Bahasa Indonesia |

---

# 1. Product Overview

## 1.1. Product Description

Eduardus Defino Ananda Hutama's Personal Portfolio is a modern, interactive, and visually immersive personal portfolio website designed to showcase professional identity, engineering capabilities, selected projects, technical interests, experience, and achievements.

The website positions its owner at the intersection of **Cybersecurity and Software Engineering**, presenting both disciplines with equal importance.

The portfolio will combine a cinematic, 3D-enhanced homepage with dedicated project detail pages. It should communicate technical competence through real projects, technical case studies, engineering decisions, and verifiable accomplishments.

Rather than functioning as a conventional resume website, the portfolio should provide an engaging experience that allows visitors to understand not only what has been built, but also the thinking and engineering process behind it.

## 1.2. Product Vision

Build a distinctive digital identity that demonstrates the ability to explore, engineer, and secure technology through practical projects and continuous learning.

The website should communicate:

- Technical curiosity and engineering mindset.
- Equal interest in cybersecurity and software engineering.
- Practical problem-solving capabilities.
- Commitment to continuous learning and experimentation.
- Professional identity with a distinctive visual presentation.

## 1.3. Tagline

**"Building Secure. Engineering Beyond."**

This tagline must be consistently used across the portfolio's primary branding where appropriate.

## 1.4. Product Objectives

1. Establish a recognizable personal brand and professional online presence.
2. Showcase four carefully selected featured projects.
3. Present technical projects through structured case studies.
4. Communicate skills, experience, education, and achievements.
5. Provide accessible links to GitHub, LinkedIn, Email, and BuktiKarya.
6. Deliver a cinematic visual experience without compromising usability or performance.
7. Support Indonesian and English audiences.
8. Establish a maintainable foundation for future portfolio expansion.

## 1.5. Non-Goals

The initial release will not include:

- An internal blogging or technical writing platform.
- A contact form.
- Visitor analytics or behavioral tracking.
- A CMS or database-backed content management system.
- A public security dashboard.
- A public repository catalog containing every GitHub repository.
- A complex authentication system.
- A light theme.
- Unnecessary real-time integrations.
- Heavy 3D interactions that make the website unusable on lower-end devices.

Technical writing is already available through BuktiKarya, so a separate writing platform would duplicate existing functionality.

---

# 2. Target Audience

## 2.1. Primary Audience

### Recruiters and Hiring Managers

People interested in evaluating technical capabilities, project experience, professional interests, and career direction.

Their primary needs:

- Quickly understand the portfolio owner's background.
- Identify relevant technical skills.
- Review selected projects.
- Access professional contact information.
- Verify project ownership and supporting evidence.

### Developers and Technical Professionals

People interested in understanding the implementation, architecture, engineering decisions, and technologies behind the featured projects.

Their primary needs:

- Explore project documentation.
- Understand technical challenges and solutions.
- Review architecture diagrams.
- Access relevant repositories.
- Evaluate engineering approaches.

### Technology Enthusiasts and Potential Collaborators

People interested in technology, cybersecurity, Linux, software engineering, and open-source projects.

Their primary needs:

- Discover interesting projects.
- Understand the portfolio owner's technical interests.
- Find opportunities for collaboration or discussion.

## 2.2. User Experience Priorities

The website must support three common visitor behaviors:

1. **Quick exploration:** Visitors can understand the owner's identity and interests within a short time.
2. **Deep exploration:** Visitors can inspect project case studies and technical details.
3. **Direct connection:** Visitors can easily access contact and professional platforms.

---

# 3. Brand Identity and Visual Direction

## 3.1. Visual Concept

**Minimalist 3D Cinematic**

The visual direction combines:

- Minimalist and editorial layouts.
- Cinematic 3D elements.
- Strong typography.
- Generous whitespace.
- Subtle depth and parallax.
- Carefully controlled motion.
- Technical and abstract visual language.

The result should feel modern, sophisticated, technical, and distinctive.

Avoid excessive cyberpunk aesthetics, neon overload, unnecessary HUD elements, or generic cybersecurity stock visuals.

## 3.2. Color Palette

Primary palette: **Graphite & Electric Cyan**

| Token | Suggested Value | Usage |
|---|---|---|
| Background | `#0B0D10` | Main background |
| Surface | `#12161C` | Cards and containers |
| Elevated Surface | `#1A2028` | Elevated components |
| Primary Text | `#F2F5F8` | Main typography |
| Secondary Text | `#9AA5B1` | Supporting typography |
| Muted Text | `#687482` | Metadata |
| Accent Cyan | `#00D9FF` | Primary accent |
| Silver | `#C4CDD6` | Secondary accent |
| Subtle Blue | `#426A9C` | Ambient lighting |
| Subtle Purple | `#62538F` | Optional atmospheric accent |
| Border | `#252D37` | Dividers and borders |

These values are initial design tokens and may be refined during visual implementation.

### Color Guidelines

- Graphite and charcoal dominate the interface.
- Electric cyan is reserved for meaningful highlights.
- Silver supports typography and secondary visual elements.
- Blue and purple may be used in subtle gradients or ambient lighting.
- Glow effects must remain restrained.
- Maintain sufficient text and component contrast.

## 3.3. Typography

Use a hybrid typography system:

- Modern sans-serif for body text, navigation, and general UI.
- Expressive display typography for major headings.
- Editorial typography for numbers, metadata, and project labels.

Suggested font direction:

- Inter, Geist, or similar modern sans-serif.
- Space Grotesk, Sora, or similar expressive display font.

Final font selection should prioritize readability, visual consistency, and loading performance.

## 3.4. Logo and Personal Branding

### Primary Logo

An abstract fusion monogram based on the initials **ED**.

Design direction:

- E and D should merge into one recognizable abstract symbol.
- Geometric construction.
- Minimalist and modern.
- Slightly futuristic.
- Graphite, silver, and electric cyan palette.
- Avoid a generic text-only lettermark.

### Supporting Symbol

A complementary abstract geometric symbol may be used to reinforce the visual identity.

### Logo Applications

- Navigation bar.
- Favicon.
- Loading indicator.
- Footer.
- Social preview assets.
- Browser and application metadata.

The final logo must remain recognizable at small sizes.

---

# 4. Information Architecture

## 4.1. Website Structure

The website follows a hybrid architecture:

- Cinematic single-page homepage.
- Dedicated project detail pages.
- Bilingual routing.
- Conventional browser navigation.

## 4.2. Sitemap

Initial proposed routing:

```text
/
├── /en
│   ├── /projects/atlas-homeserver
│   ├── /projects/heavydesk
│   ├── /projects/labkeu-pentest
│   └── /projects/cybercode
│
├── /id
│   ├── /projects/atlas-homeserver
│   ├── /projects/heavydesk
│   ├── /projects/labkeu-pentest
│   └── /projects/cybercode
│
├── /404
└── /500
```

Routing may use Next.js App Router with a locale segment.

The root route `/` should redirect to the English homepage for the initial visit.

The architecture should support language switching while preserving the equivalent page whenever possible.

## 4.3. Homepage Section Order

The homepage must follow this order:

1. Hero.
2. About.
3. Featured Projects.
4. Skills & Technologies.
5. Experience & Achievements.
6. Contact.
7. Footer.

Each section should have a distinct visual rhythm while maintaining a consistent design language.

---

# 5. Homepage Requirements

## 5.1. Hero Section

### Purpose

Establish the portfolio owner's identity, positioning, and visual personality immediately.

### Required Content

- Full name: Eduardus Defino Ananda Hutama.
- Tagline: "Building Secure. Engineering Beyond."
- Opening statement.
- Personal introduction.
- Primary CTA: Explore Portfolio.
- Secondary CTA: View Projects.
- Abstract 3D visual.

### Hero Composition

Use a hybrid layout combining:

- Cinematic 3D showcase.
- Split composition.
- Strong typographic hierarchy.
- Controlled negative space.

### Introduction Style

The introduction must combine two writing approaches:

1. A short, bold opening statement.
2. A natural first-person introduction explaining the owner's interests and engineering approach.

The introduction should sound personal, professional, and authentic.

Do not invent experience, qualifications, or professional claims.

### 3D Hero Object

Create a custom abstract geometric object combining:

- Abstract geometric structures.
- A digital core.
- Subtle cybernetic node or network details.
- Metallic or glass-like materials.
- Electric cyan lighting.

Interaction:

- Subtle mouse-responsive movement on desktop.
- Restrained camera movement.
- Optional depth and parallax.
- Simplified presentation on mobile.

The 3D object must support static fallback rendering.

### Hero Background

Use a combination of:

- Atmospheric charcoal/graphite gradient.
- Subtle blue and purple ambient lighting.
- Fine grid or particle details.
- Restrained cyan accents.

The background must never overpower the name or tagline.

## 5.2. About Section

### Purpose

Present the portfolio owner's personal and engineering identity.

### Content Structure

The section should combine three narrative elements:

**Personal Journey**
- Introduction to technology.
- Learning journey.
- Development of technical interests.
- Relevant educational background.

**Engineering Mindset**
- Problem-solving approach.
- Practical experimentation.
- Interest in understanding systems.
- Approach to building and improving solutions.

**Career Direction**
- Cybersecurity interests.
- Software engineering interests.
- Technical areas currently being explored.
- Future professional direction.

Use a natural first-person voice.

Avoid exaggerated claims and generic self-promotional language.

## 5.3. Featured Projects Section

Display exactly four featured projects on the homepage.

### Featured Projects

| Project | Slug |
|---|---|
| Atlas Homeserver | `atlas-homeserver` |
| HeavyDesk | `heavydesk` |
| LabKeu Pentest | `labkeu-pentest` |
| Cybercode | `cybercode` |

Only selected projects should appear.

Other repositories can be discovered through the owner's GitHub profile.

### Presentation Style

Use immersive project sections featuring:

- Large project visuals.
- Project title.
- Short description.
- Project category.
- Relevant technologies.
- Selected metadata.
- View Case Study CTA.
- GitHub link where available.

Use scroll-triggered animations and transitions to create a cinematic storytelling experience.

### Project Ordering

Project presentation should support dynamic ordering based on GitHub metadata.

Initial ordering strategy:

1. Use last-updated information as the primary activity signal.
2. Use stars as supporting metadata, not as a direct measure of project quality.
3. Apply deterministic sorting to prevent unnecessary visual reordering.
4. Use a curated manual order as a fallback when metadata is unavailable.

The implementation must avoid unstable ordering caused by trivial repository updates.

The sorting logic should be configurable without changing the project content.

## 5.4. Skills & Technologies Section

### Purpose

Communicate technical capabilities and areas of interest.

### Presentation

Use a combination of:

- Categorized skill groups.
- Technology logos or icons.
- Short descriptions.
- Subtle hover interactions.

Possible categories include:

- Cybersecurity.
- Programming and Software Engineering.
- Linux and System Administration.
- Networking.
- DevOps and Automation.
- Development Tools.

The final technologies and skills must be based on verified information.

### Important Rules

- Do not use arbitrary proficiency percentages.
- Do not invent skill levels.
- Avoid presenting every technology ever explored as a professional competency.
- Distinguish between practical experience and learning interests when necessary.

## 5.5. Experience & Achievements Section

Use a hybrid layout combining:

- Timeline for education and experience.
- Cards for certificates, courses, competitions, and notable achievements.

Potential content categories:

- Education.
- Internship or practical work experience.
- Certifications.
- Technical competitions.
- Relevant learning programs.

All entries must be verifiable and accurately described.

Simulated projects, training exercises, and actual employment must not be presented as equivalent experiences.

## 5.6. Contact Section

Provide a simple and accessible contact area.

Required platforms:

- GitHub.
- LinkedIn.
- Email.
- BuktiKarya.

### Requirements

- Use recognizable icons.
- Provide accessible labels.
- Make links easy to interact with.
- Open external destinations appropriately.
- Use a direct email CTA.

No contact form is required.

## 5.7. Footer

Use an extended footer with a subtle cinematic visual treatment.

Required elements:

- Owner's name.
- Copyright information.
- Social links.
- Section navigation.
- Back-to-top interaction.
- Brand identity.

Keep the footer visually consistent with the rest of the website.

---

# 6. Project Detail Pages

## 6.1. Overview

Each featured project must have its own dedicated case study page.

The project page should communicate the development story, technical decisions, architecture, challenges, and outcomes.

The design must be consistent across all four projects while allowing project-specific visual content.

## 6.2. Project Detail Structure

Every project detail page must support the following ten sections:

### 1. Project Hero

- Project name.
- Short description.
- Project category.
- Main visual.
- Relevant technologies.
- Repository or demo CTA, when available.

### 2. Overview

Explain:

- What the project is.
- Its purpose.
- Its context.
- Its primary functionality.

### 3. Problem & Objectives

Describe:

- The problem or need that motivated the project.
- The intended users or use case, if applicable.
- Project objectives.
- Scope and limitations.

### 4. Architecture & System Design

Present relevant technical architecture.

Possible visual materials:

- System architecture diagrams.
- Infrastructure diagrams.
- Data flow diagrams.
- Network diagrams.
- Component relationships.

Diagrams should be included only when they provide meaningful technical information.

### 5. Development Process

Explain:

- Development approach.
- Major implementation stages.
- Important technical decisions.
- Tools and technologies used.

### 6. Challenges & Solutions

Present meaningful technical challenges and how they were addressed.

Use a clear structure:

```text
Challenge
    ↓
Investigation
    ↓
Solution
    ↓
Outcome
```

### 7. Results & Outcomes

Explain:

- What was successfully implemented.
- Demonstrable functionality.
- Technical results.
- Lessons learned.
- Current project status.

Avoid fabricated statistics or unsupported performance claims.

### 8. Tech Stack

Display the technologies actually used.

Each technology may include:

- Name.
- Logo or icon.
- Short contextual description.

### 9. Project Links

Provide relevant links:

- GitHub repository.
- Live demo, if available.
- Related documentation, if available.

Do not render unavailable links as active buttons.

### 10. Next Project

Provide navigation to another featured project.

The section should include:

- Project title.
- Short description.
- Preview visual.
- Navigation CTA.

## 6.3. Project Navigation

Project navigation must use cinematic transitions where practical.

Requirements:

- Clicking a project opens its dedicated page.
- Browser back and forward navigation must work normally.
- Direct access to project URLs must work.
- Refreshing a project page must not break the page.
- Navigation must remain usable without animation support.

---

# 7. GitHub Integration

## 7.1. Integration Strategy

Use a hybrid content model:

**Manually authored project storytelling + automatically fetched GitHub metadata.**

Manual content controls the project's narrative, screenshots, architecture, technical explanations, and case study.

GitHub provides selected repository metadata.

## 7.2. Metadata Fields

Retrieve when available:

- Repository name.
- Stars.
- Forks.
- Primary programming language.
- Last updated timestamp.
- Repository URL.

Only display metadata that is relevant and successfully retrieved.

## 7.3. Data Refresh

Use server-side caching with a target revalidation interval of six hours.

Requirements:

- Cache GitHub API responses.
- Avoid unnecessary API requests.
- Preserve the last known valid metadata when refresh fails.
- Gracefully handle missing repositories.
- Avoid exposing private tokens to the client.

## 7.4. API Failure Handling

If GitHub API requests fail:

1. Continue rendering manually authored project content.
2. Use the last cached metadata when available.
3. Hide unavailable metadata rather than showing misleading values.
4. Do not block project navigation.
5. Log useful diagnostic information without exposing secrets.

## 7.5. Authentication and Environment Variables

If authenticated GitHub API access is needed, use a server-side token stored in Vercel environment variables.

Example:

```env
GITHUB_TOKEN=
```

Never expose the token through:

- Client-side JavaScript.
- Public environment variables.
- Browser network responses.
- Source-controlled configuration files.

Use the minimum permissions required.

---

# 8. Internationalization (i18n)

## 8.1. Supported Languages

| Language | Locale | Status |
|---|---|---|
| English | `en` | Primary |
| Bahasa Indonesia | `id` | Secondary |

## 8.2. Default Language

English is the default language for first-time visitors.

The root route should resolve to the English version.

## 8.3. Language Switcher

Provide a visible `EN | ID` switcher.

Requirements:

- Preserve the current page when switching languages.
- Preserve the equivalent project page where possible.
- Persist the selected language preference.
- Avoid unnecessary full-page reloads.
- Provide accessible labels.

## 8.4. Translation Requirements

All major interface content must support both languages:

- Navigation.
- Hero.
- About.
- Projects.
- Skills.
- Experience.
- Achievements.
- Contact.
- Footer.
- Project detail pages.
- Error pages.

Translations should be natural rather than literal word-for-word translations.

## 8.5. SEO and Locale Handling

Each language must have:

- Locale-specific title and description.
- Correct canonical URL.
- Appropriate `hreflang` metadata.
- Localized Open Graph metadata.
- Search-engine-accessible routes.

---

# 9. Navigation and Interaction

## 9.1. Navigation System

Use a hybrid navigation design.

### Desktop

- Minimal floating transparent navbar.
- Navbar appearance changes subtly while scrolling.
- Cinematic overlay menu.
- Language switcher.
- Section navigation.
- Project navigation.

### Mobile

- Compact navigation.
- Touch-friendly controls.
- Lightweight overlay menu.
- No hover-only interactions.

## 9.2. Micro-interactions

Include:

- Standard cursor behavior.
- Selective magnetic button effect on desktop.
- Hover feedback for project cards.
- Hover feedback for social links.
- Smooth section transitions.
- Subtle button state animations.

Magnetic interactions must not interfere with normal pointer behavior.

Disable or simplify effects on touch devices.

## 9.3. Motion Guidelines

Animations should improve the experience rather than become an obstacle.

Requirements:

- Smooth transitions.
- Consistent timing.
- No unnecessary movement.
- No excessive visual effects.
- Respect reduced-motion preferences.
- Provide equivalent functionality without animation.

---

# 10. Adaptive Animation and 3D Strategy

## 10.1. Animation Modes

### Desktop

Enable the complete cinematic experience where supported:

- 3D hero object.
- Mouse-responsive movement.
- Parallax.
- Scroll-triggered animation.
- Camera movement.
- Cinematic page transitions.

### Tablet

Use a reduced animation profile.

- Simplified 3D presentation.
- Reduced particle count.
- Limited parallax.
- Optimized transitions.

### Mobile

Prioritize usability and battery efficiency.

- Simplified or static 3D presentation.
- Reduced animation complexity.
- No hover-dependent interactions.
- Touch-friendly navigation.
- Reduced particle effects.

### Lower-End Devices

Adapt rendering based on capability and runtime performance.

Possible adjustments:

- Lower rendering resolution.
- Reduced device pixel ratio.
- Lower particle count.
- Simplified materials.
- Reduced animation frequency.
- Static fallback when necessary.

Do not assume that every desktop device can run the full visual experience smoothly.

## 10.2. WebGL Fallback

If WebGL is unavailable or initialization fails:

- Display a static visual alternative.
- Preserve all text and functionality.
- Do not block the homepage.
- Do not repeatedly retry failed initialization.
- Keep navigation and content fully accessible.

## 10.3. Reduced Motion

Respect `prefers-reduced-motion`.

When enabled:

- Disable nonessential parallax.
- Remove or reduce large camera movements.
- Avoid unnecessary animated transitions.
- Use static visual alternatives.
- Preserve the full information hierarchy.

---

# 11. Technical Architecture

## 11.1. Technology Stack

| Layer | Technology |
|---|---|
| Framework | Next.js |
| Language | TypeScript |
| Styling | Tailwind CSS |
| 3D Rendering | Three.js |
| React 3D Integration | React Three Fiber |
| Animation | CSS animations and a suitable React animation library |
| Content | TypeScript / JSON / MDX |
| External Metadata | GitHub API |
| Deployment | Vercel |
| Version Control | Git / GitHub |

Technology versions should be selected from stable, mutually compatible releases at implementation time.

Avoid adopting unnecessary libraries.

## 11.2. Rendering Strategy

Use Next.js rendering capabilities appropriately.

Recommended approach:

- Server-render the primary content where practical.
- Use static generation for project pages where content is stable.
- Use server-side data fetching or cached server functions for GitHub metadata.
- Dynamically import 3D components.
- Load nonessential interactive components only when required.

The website must remain usable even if JavaScript-dependent visual enhancements fail.

## 11.3. Suggested Project Structure

```text
portfolio/
├── public/
│   ├── images/
│   ├── icons/
│   ├── models/
│   ├── diagrams/
│   └── fonts/
│
├── src/
│   ├── app/
│   │   ├── [locale]/
│   │   │   ├── page.tsx
│   │   │   └── projects/
│   │   │       └── [slug]/
│   │   │           └── page.tsx
│   │   ├── api/
│   │   │   └── github/
│   │   ├── layout.tsx
│   │   ├── not-found.tsx
│   │   └── error.tsx
│   │
│   ├── components/
│   │   ├── layout/
│   │   ├── navigation/
│   │   ├── sections/
│   │   ├── projects/
│   │   ├── ui/
│   │   └── three/
│   │
│   ├── content/
│   │   ├── en/
│   │   ├── id/
│   │   └── projects/
│   │
│   ├── config/
│   ├── hooks/
│   ├── lib/
│   │   ├── github/
│   │   ├── i18n/
│   │   ├── seo/
│   │   └── utils/
│   │
│   ├── styles/
│   └── types/
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── .env.example
├── next.config.ts
├── package.json
├── README.md
└── PRD.md
```

This is a suggested structure, not a requirement to create every directory immediately.

The implementation should remain modular without introducing unnecessary abstractions.

## 11.4. Content Management

Use static content files maintained through Git.

Content should be separated from presentation components.

Recommended content entities:

- Personal profile.
- Navigation labels.
- Homepage sections.
- Skills.
- Education.
- Experience.
- Achievements.
- Social links.
- Projects.
- Project translations.
- Project media.

No CMS or database is required for the initial release.

---

# 12. Project Content Model

Use a structured content model to simplify maintenance and localization.

Example:

```ts
type Project = {
  slug: string;
  name: string;
  category: string;
  featured: boolean;

  repository?: string;
  demoUrl?: string;

  description: {
    en: string;
    id: string;
  };

  overview: {
    en: string;
    id: string;
  };

  problem: {
    en: string;
    id: string;
  };

  objectives: {
    en: string[];
    id: string[];
  };

  architecture: {
    en: string;
    id: string;
  };

  developmentProcess: {
    en: string;
    id: string;
  };

  challenges: {
    en: Array<{
      challenge: string;
      solution: string;
    }>;

    id: Array<{
      challenge: string;
      solution: string;
    }>;
  };

  outcomes: {
    en: string[];
    id: string[];
  };

  technologies: string[];

  media: {
    hero?: string;
    screenshots?: string[];
    diagrams?: string[];
  };
};
```

The actual schema may be refined during implementation.

Important:

- Do not fabricate project information.
- Optional fields must be handled gracefully.
- Missing images must not break the page.
- Missing demo URLs must not create broken CTAs.
- Content must be available in both supported languages before a page is considered complete.

---

# 13. SEO Requirements

Implement advanced but proportionate SEO.

## 13.1. Metadata

Every route must support:

- Unique page title.
- Unique meta description.
- Canonical URL.
- Open Graph metadata.
- Appropriate social preview image.
- Locale metadata.
- Relevant structured data.

## 13.2. Technical SEO

Required:

- `sitemap.xml`.
- `robots.txt`.
- Canonical URLs.
- `hreflang`.
- Semantic HTML.
- Descriptive URLs.
- Image optimization.
- Proper heading hierarchy.
- Crawlable project pages.

## 13.3. Structured Data

Use relevant Schema.org types.

Potential types:

- Person.
- WebSite.
- CreativeWork or SoftwareSourceCode for relevant projects.

Only include structured data that accurately represents the actual content.

Do not invent ratings, reviews, employment history, or credentials.

## 13.4. Social Sharing

Provide suitable Open Graph images for:

- Homepage.
- Individual project pages.

Use consistent branding and readable typography.

---

# 14. Performance Requirements

## 14.1. Performance Philosophy

Balance visual quality and performance.

The cinematic experience must not compromise the accessibility of content or the responsiveness of the interface.

## 14.2. Optimization Strategy

Required:

- Lazy loading for noncritical assets.
- Dynamic imports for 3D components.
- Next.js Image optimization.
- Code splitting.
- Optimized font loading.
- Compressed images and 3D assets.
- Server-side caching for external metadata.
- Reduced animation complexity on mobile.
- WebGL fallback.
- Reduced-motion support.

## 14.3. Performance Targets

Target metrics:

| Metric | Target |
|---|---:|
| Lighthouse Performance | ≥85 |
| Lighthouse Accessibility | ≥90 |
| Lighthouse SEO | ≥90 |
| Largest Contentful Paint | ≤2.5s |
| Cumulative Layout Shift | ≤0.1 |
| Interaction to Next Paint | ≤200ms |

These are acceptance goals under reasonable test conditions, not unconditional guarantees for every network or device.

Test both the homepage and project detail pages.

Prioritize real-user content rendering over the time required to load decorative 3D assets.

---

# 15. Accessibility Requirements

Target standard: **WCAG 2.2 Level AA**.

Required:

- Semantic HTML.
- Keyboard navigation.
- Visible focus indicators.
- Accessible navigation.
- Sufficient color contrast.
- Descriptive image alt text.
- Accessible button labels.
- Screen-reader-friendly structure.
- Reduced-motion support.
- Touch-friendly controls.
- No essential information conveyed through color alone.

All important content and navigation must remain accessible without WebGL.

Accessibility testing should include both automated tools and manual keyboard testing.

---

# 16. Security Requirements

The website should follow a security-focused development approach.

## 16.1. Security Headers

Configure appropriate HTTP security headers:

- Content-Security-Policy (CSP).
- Strict-Transport-Security (HSTS).
- X-Content-Type-Options.
- Referrer-Policy.
- Permissions-Policy.

CSP must be configured to support the actual assets and integrations used by the website without unnecessarily weakening restrictions.

## 16.2. Application Security

Required:

- HTTPS through the deployment platform.
- Server-side secret management.
- Input validation where applicable.
- Safe output rendering.
- Protection against XSS.
- Appropriate CSRF protections for any future state-changing endpoints.
- Protection against injection vulnerabilities.
- Secure external link handling.
- Least-privilege API access.
- Dependency auditing.
- No unnecessary public endpoints.

## 16.3. Sensitive Information

Never expose:

- API tokens.
- Private repository information.
- Private environment variables.
- Credentials.
- Internal infrastructure details.
- Sensitive configuration files.

Do not publish operational details from private systems merely to make a case study look more technical.

## 16.4. Privacy

Initial release must not implement visitor analytics or behavioral tracking.

Only collect or process information necessary for the website's intended functionality.

---

# 17. Error Handling and Loading Experience

## 17.1. Loading Strategy

Use smart loading rather than a mandatory full-screen preloader.

Requirements:

- Main content should appear quickly.
- 3D assets should load asynchronously.
- Lazy-load noncritical visual elements.
- Use loading indicators only when necessary.
- Display progress when a significant asset genuinely requires loading.
- Provide a static fallback if 3D initialization fails.

Do not delay access to primary content merely to complete decorative animations.

## 17.2. Error Pages

Create branded:

- 404 Not Found.
- 500 Server Error.

Design requirements:

- Graphite and Electric Cyan branding.
- Lightweight abstract illustration.
- Clear error message.
- Homepage navigation CTA.
- Consistent typography.
- Responsive layout.

Error pages must remain functional without WebGL.

## 17.3. External Service Failures

The website must remain operational if:

- GitHub API is unavailable.
- A project image fails to load.
- WebGL is unsupported.
- A nonessential animation fails.
- External metadata is missing.

External services must never become a single point of failure for core website navigation.

---

# 18. Responsive Design

Support:

- Desktop.
- Laptop.
- Tablet.
- Mobile.

Desktop and mobile have equal importance.

## 18.1. Desktop

- Full cinematic experience.
- Expanded navigation.
- Richer 3D presentation.
- Larger project visuals.
- More generous spacing.

## 18.2. Tablet

- Adaptive grid layouts.
- Simplified animations.
- Appropriate typography scaling.
- Touch-friendly interactions.

## 18.3. Mobile

- Distinct, simplified layout.
- Compact navigation.
- Optimized project presentation.
- Reduced 3D complexity.
- Touch-friendly buttons.
- No hover-only functionality.
- Readable typography and spacing.

Responsive behavior should be based on layout requirements and device capabilities, not solely on device labels.

---

# 19. Browser Compatibility

Support the latest stable versions of:

- Google Chrome.
- Mozilla Firefox.
- Microsoft Edge.
- Apple Safari.

The website must degrade gracefully when browser features such as WebGL are unavailable.

Core content and navigation must remain functional across supported browsers.

---

# 20. Testing Strategy

Use a comprehensive but proportionate testing strategy.

## 20.1. Unit Testing

Test:

- Utility functions.
- Project sorting logic.
- Localization utilities.
- Content validation.
- Metadata formatting.
- Data transformation.

## 20.2. Integration Testing

Test:

- GitHub metadata retrieval.
- Cache behavior.
- Locale routing.
- Project content rendering.
- Error handling.
- Fallback behavior.

## 20.3. End-to-End Testing

Test critical visitor journeys:

1. Open the homepage.
2. Navigate through homepage sections.
3. Open a featured project.
4. Navigate between project pages.
5. Switch language.
6. Use browser back and forward.
7. Open external links.
8. Navigate on mobile.
9. Access the website without WebGL.
10. Access the website with reduced motion enabled.

## 20.4. Accessibility Testing

Verify:

- Keyboard navigation.
- Focus visibility.
- Screen-reader labels.
- Color contrast.
- Heading hierarchy.
- Reduced-motion behavior.

## 20.5. Performance Testing

Measure:

- Lighthouse metrics.
- Initial page load.
- 3D asset loading.
- Image loading.
- Layout stability.
- Mobile performance.

## 20.6. Failure Scenario Testing

Simulate:

- GitHub API failure.
- Missing project metadata.
- Missing project images.
- WebGL initialization failure.
- Invalid project slug.
- Unknown locale.
- Network interruption.

---

# 21. Deployment and Infrastructure

## 21.1. Deployment Platform

Use Vercel.

## 21.2. Initial Domain

Use a Vercel subdomain.

Preferred initial candidate:

`eduardus-defino.vercel.app`

The final subdomain remains unconfirmed and must be checked for availability during deployment.

If unavailable, choose an appropriate alternative.

## 21.3. Deployment Requirements

- Connect the GitHub repository to Vercel.
- Configure environment variables.
- Enable automatic deployment from the designated production branch.
- Use preview deployments for development changes.
- Validate production build before deployment.
- Verify HTTPS.
- Verify metadata and SEO routes.
- Verify all project pages.
- Verify locale routing.

## 21.4. Environment Configuration

Provide an `.env.example` file.

Example:

```env
GITHUB_TOKEN=
NEXT_PUBLIC_SITE_URL=
```

Only expose variables that are genuinely safe for client-side use.

`GITHUB_TOKEN` must remain server-side.

`NEXT_PUBLIC_SITE_URL` should be configured with the final production URL.

---

# 22. Future Extensibility

The initial release should remain simple and maintainable while allowing future improvements.

Potential future additions:

- Privacy-friendly analytics.
- Additional featured projects.
- Custom domain.
- Additional project documentation.
- More advanced project visualizations.
- Optional technical writing integration.
- Additional language support.

These features are not part of the initial release and should not delay its delivery.

---

# 23. Acceptance Criteria

The initial release is considered complete when all required criteria are satisfied.

## 23.1. Branding and Design

- [ ] Portfolio displays the correct full name.
- [ ] Tagline is displayed correctly.
- [ ] Graphite and Electric Cyan design system is implemented.
- [ ] Abstract Fusion ED identity is implemented.
- [ ] Dark-only interface is consistent.
- [ ] Typography hierarchy is consistent.
- [ ] Homepage follows the approved visual direction.

## 23.2. Homepage

- [ ] Hero section is complete.
- [ ] About section is complete.
- [ ] Exactly four featured projects are displayed.
- [ ] Skills section is complete.
- [ ] Experience and achievements section is complete.
- [ ] Contact section is complete.
- [ ] Footer is complete.

## 23.3. Project Pages

- [ ] Four dedicated project pages exist.
- [ ] Each page follows the ten-section case study structure.
- [ ] Project content is factually verified.
- [ ] Available repository links work.
- [ ] Missing optional content does not break rendering.
- [ ] Browser navigation works correctly.

## 23.4. Internationalization

- [ ] English is the initial default.
- [ ] Indonesian translation is available.
- [ ] Language switcher works.
- [ ] Language preference persists.
- [ ] Equivalent pages are preserved when switching languages.
- [ ] Localized SEO metadata is implemented.

## 23.5. Interaction and Animation

- [ ] Navigation works on desktop and mobile.
- [ ] Project transitions work.
- [ ] 3D hero works on supported devices.
- [ ] Static fallback works without WebGL.
- [ ] Reduced-motion preferences are respected.
- [ ] Touch devices do not depend on hover.

## 23.6. GitHub Integration

- [ ] Repository metadata is retrieved where available.
- [ ] Metadata uses server-side caching.
- [ ] Target cache revalidation interval is six hours.
- [ ] API failures do not break project pages.
- [ ] Secrets are not exposed to the client.

## 23.7. Quality

- [ ] Lighthouse Performance ≥85.
- [ ] Lighthouse Accessibility ≥90.
- [ ] Lighthouse SEO ≥90.
- [ ] LCP ≤2.5s.
- [ ] CLS ≤0.1.
- [ ] INP ≤200ms.
- [ ] WCAG 2.2 AA requirements are addressed.
- [ ] Security headers are configured.
- [ ] Critical user journeys pass testing.
- [ ] Website works on supported browsers.

## 23.8. Deployment

- [ ] Production deployment is available on Vercel.
- [ ] HTTPS works.
- [ ] Environment variables are configured.
- [ ] Sitemap and robots.txt are accessible.
- [ ] Error pages work.
- [ ] Production URL is finalized.

---

# 24. Implementation Roadmap

Implementation should proceed in controlled phases.

## Phase 1: Foundation

Objectives:

- Initialize Next.js project.
- Configure TypeScript and Tailwind CSS.
- Establish project structure.
- Configure fonts and design tokens.
- Implement routing and localization.
- Establish reusable UI components.

Deliverable: Working application foundation.

## Phase 2: Brand Identity and Visual System

Objectives:

- Implement logo and monogram.
- Establish color and typography system.
- Create navigation.
- Build reusable layout components.
- Implement responsive design foundations.

Deliverable: Consistent visual design system.

## Phase 3: Homepage Development

Objectives:

- Build hero section.
- Implement About section.
- Build Featured Projects.
- Implement Skills section.
- Build Experience and Achievements.
- Implement Contact and Footer.

Deliverable: Complete static homepage structure.

## Phase 4: 3D and Interaction

Objectives:

- Implement 3D hero object.
- Add cinematic transitions.
- Add scroll-triggered animations.
- Implement micro-interactions.
- Add adaptive rendering.
- Implement WebGL fallback.
- Implement reduced-motion behavior.

Deliverable: Functional cinematic experience.

## Phase 5: Project Case Studies

Objectives:

- Build project detail template.
- Implement all four project routes.
- Add project storytelling content.
- Add architecture diagrams and screenshots where available.
- Implement project navigation.

Deliverable: Four complete project detail pages.

## Phase 6: GitHub Integration

Objectives:

- Integrate GitHub API.
- Implement server-side caching.
- Implement metadata rendering.
- Implement error handling.
- Implement stable project ordering.

Deliverable: Functional GitHub metadata integration.

## Phase 7: SEO, Accessibility, and Security

Objectives:

- Implement page metadata.
- Add structured data.
- Configure sitemap and robots.txt.
- Implement security headers.
- Validate accessibility.
- Audit dependencies and application security.

Deliverable: Production-ready quality baseline.

## Phase 8: Testing and Optimization

Objectives:

- Execute unit tests.
- Execute integration tests.
- Execute E2E tests.
- Test responsive layouts.
- Test failure scenarios.
- Optimize performance.
- Validate browser compatibility.

Deliverable: Verified release candidate.

## Phase 9: Deployment

Objectives:

- Connect GitHub repository to Vercel.
- Configure production environment variables.
- Deploy production build.
- Validate production routes.
- Verify SEO and HTTPS.
- Finalize Vercel subdomain.

Deliverable: Public portfolio website.

---

# 25. Content and Asset Requirements

The following information must be supplied or verified before final content integration.

## 25.1. Personal Information

- [ ] Final personal introduction.
- [ ] About section narrative.
- [ ] Education details.
- [ ] Experience details.
- [ ] Career interests and direction.

## 25.2. Social and Contact Information

- [ ] GitHub profile URL.
- [ ] LinkedIn profile URL.
- [ ] Public contact email.
- [ ] BuktiKarya profile URL.

## 25.3. Project Information

For each of the four featured projects:

- [ ] Repository URL.
- [ ] Verified project description.
- [ ] Project objectives.
- [ ] Architecture information.
- [ ] Development process.
- [ ] Technical challenges.
- [ ] Results and current status.
- [ ] Technology stack.
- [ ] Screenshots.
- [ ] Architecture diagrams, when relevant.
- [ ] Live demo URL, if available.

## 25.4. Skills and Achievements

- [ ] Verified technical skills.
- [ ] Education timeline.
- [ ] Relevant experience.
- [ ] Certificates.
- [ ] Courses.
- [ ] Competitions and achievements.

## 25.5. Design Assets

- [ ] Final ED monogram.
- [ ] Supporting abstract symbol.
- [ ] 3D hero asset.
- [ ] Project screenshots.
- [ ] Project diagrams.
- [ ] Open Graph images.
- [ ] Favicon.

Do not block development of the application foundation while waiting for every final asset. Use clearly identified placeholders where necessary.

---

# 26. Open Questions and Implementation Notes

The following items are intentionally left configurable or pending verification.

| Item | Status |
|---|---|
| Final Vercel subdomain | TBD |
| Public contact email | To be supplied |
| LinkedIn URL | To be supplied |
| Final project repository URLs | To be verified |
| Project screenshots and diagrams | To be supplied |
| Final biography and introduction | To be finalized |
| Verified skills and achievements | To be finalized |
| Final 3D hero asset | To be designed |
| Final ED logo artwork | To be designed |

Implementation notes:

1. Do not invent missing personal information.
2. Do not fabricate project outcomes or metrics.
3. Do not present learning exercises as professional employment.
4. Do not expose private infrastructure or sensitive technical information.
5. Do not introduce features outside the agreed initial scope without justification.
6. Prioritize accessibility and content availability over visual effects.
7. Keep the architecture maintainable and avoid unnecessary complexity.
8. Treat this PRD as the source of truth for the initial release.
9. If a requirement must change, document the reason and update this PRD.
10. Validate all external URLs before publishing.

---

# 27. Final Product Definition

The final product is a bilingual, dark-themed, cinematic personal portfolio built with Next.js, TypeScript, Tailwind CSS, and Three.js.

It combines:

- A distinctive abstract ED visual identity.
- A cinematic 3D-enhanced homepage.
- A personal and engineering-focused About section.
- Four featured project case studies.
- Skills, experience, and achievements.
- GitHub metadata integration.
- English and Indonesian localization.
- Direct links to GitHub, LinkedIn, Email, and BuktiKarya.
- Responsive and adaptive visual experiences.
- Security-conscious architecture.
- SEO, accessibility, and performance optimization.
- Deployment through Vercel.

The core principle is simple:

**The portfolio should demonstrate engineering through real work, communicate identity through thoughtful design, and deliver an immersive experience without sacrificing performance, accessibility, or credibility.**

**End of Document.**