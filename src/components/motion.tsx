"use client";

import { useEffect, useRef, useState } from "react";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Reveals elements marked with `data-reveal` ("" = rise, "wipe" = image wipe, "write" = script write-on)
 * as they scroll into view. Stagger with an inline `--d` delay. Styles live in globals.css.
 * Content is visible without JS: the hidden state only applies once this adds `.reveal-ready` to <html>.
 */
export function ScrollReveal() {
  useEffect(() => {
    if (!("IntersectionObserver" in window) || reducedMotion()) return;
    const root = document.documentElement;
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    // Whatever is already on screen stays visible instead of blinking out and back in.
    for (const el of els) {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) el.classList.add("is-in");
    }
    root.classList.add("reveal-ready");
    // A fully clipped element never counts as intersecting, so "wipe" and "write" watch their parent instead.
    const groups = new Map<Element, HTMLElement[]>();
    for (const el of els) {
      if (el.classList.contains("is-in")) continue;
      const clipped = el.dataset.reveal === "wipe" || el.dataset.reveal === "write";
      const target = (clipped && el.parentElement) || el;
      groups.set(target, [...(groups.get(target) ?? []), el]);
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          for (const el of groups.get(e.target) ?? []) el.classList.add("is-in");
          io.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    for (const target of groups.keys()) io.observe(target);
    return () => {
      io.disconnect();
      root.classList.remove("reveal-ready");
    };
  }, []);
  return null;
}

/** Number that counts up from 0 the first time it scrolls into view. Renders the final value on the server. */
export function CountUp({ value, duration = 1400 }: { value: number; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window) || reducedMotion()) return;
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          setShown(Math.round(value * (1 - Math.pow(1 - t, 3))));
          if (t < 1) raf = requestAnimationFrame(tick);
        };
        setShown(0);
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);

  return (
    <span ref={ref}>
      <span className="sr-only">{value}</span>
      <span aria-hidden className="tabular-nums">{shown}</span>
    </span>
  );
}
