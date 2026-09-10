"use client";
import { useEffect, useRef, type ReactNode } from "react";

/** IntersectionObserver-based section reveal. Adds `is-visible` when element scrolls into view. */
export function SectionReveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => { if (e?.isIntersecting) { el.classList.add("is-visible"); io.unobserve(el); } },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`section-reveal ${className}`}>{children}</div>;
}
