import { useEffect, useRef, useState, type ReactNode } from "react";
import { money } from "./plans";

function reducedMotion() { return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false; }

export function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(reducedMotion);
  useEffect(() => {
    const element = ref.current;
    if (!element || visible || !("IntersectionObserver" in window)) { setVisible(true); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { setVisible(true); observer.disconnect(); }
    }, { threshold: 0.06 });
    observer.observe(element);
    return () => observer.disconnect();
  }, [visible]);
  return <div ref={ref} className={`reveal ${visible ? "is-visible" : ""} ${className}`}>{children}</div>;
}

export function CountMoney({ kobo }: { kobo: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [value, setValue] = useState(kobo);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || !("IntersectionObserver" in window)) { setVisible(true); return; }
    const observer = new IntersectionObserver(entries => { if (entries.some(entry => entry.isIntersecting)) { setVisible(true); observer.disconnect(); } }, { threshold: 0.2 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!visible || reducedMotion()) { setValue(kobo); return; }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 650);
      const eased = 1 - (1 - progress) ** 3;
      setValue(Math.round(kobo * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [kobo, visible]);
  return <span ref={ref} className="num">{money(value)}</span>;
}
