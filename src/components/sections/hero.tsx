import { Button } from "@/components/ui/button";
import { heroIntroduction } from "@/content/home";
import { read } from "@/types/content";
import { t, type Locale } from "@/lib/i18n";

// Hero shows the name, the tagline, and the two CTAs. The opening statement and the
// first-person introduction are still draft (roadmap 2.3), so they are absent rather than
// invented (PRD 5.1, PRD 26 note 1). Supplying verified copy is a content-only commit:
// nothing in this component has to change. The 3D object is added on D4.
export function HeroSection({ locale }: { locale: Locale }) {
  const copy = t(locale);
  const introduction = read(heroIntroduction);

  return (
    <section id="home" className="scroll-mt-24 px-6 pt-32 pb-20 sm:px-12">
      <h1 className="font-display text-4xl leading-tight tracking-tight sm:text-6xl">
        {copy.name}
      </h1>
      <p className="mt-4 max-w-prose font-display text-xl text-accent sm:text-2xl">
        {copy.tagline}
      </p>
      {introduction ? (
        <p className="mt-8 max-w-prose text-lg text-text-secondary">{introduction}</p>
      ) : null}
      <div className="mt-10 flex flex-wrap gap-3">
        <Button href="#projects">{copy.cta.explorePortfolio}</Button>
        <Button href="#contact" variant="secondary">
          {copy.cta.contact}
        </Button>
      </div>
    </section>
  );
}
