// Lightweight scroll reveal - attaches to elements with data-reveal attribute
// Runs once after hydration, no React overhead
declare global {
  interface Window {
    __scrollRevealInitialized?: boolean;
  }
}

export function initScrollReveal() {
  if (typeof window === "undefined") return;
  if (window.__scrollRevealInitialized) return;

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const elements = document.querySelectorAll("[data-reveal]");
  if (elements.length === 0) return;

  // Add revealed class immediately for reduced motion, otherwise observe
  if (prefersReduced) {
    elements.forEach((el) => el.classList.add("revealed"));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          (entry.target as HTMLElement).classList.add("revealed");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -20px 0px" },
  );

  elements.forEach((el) => io.observe(el));
  window.__scrollRevealInitialized = true;
}