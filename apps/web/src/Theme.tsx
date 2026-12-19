import { useEffect, useState } from "react";

export function useTheme() {
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      const stored = localStorage.getItem("switchwise-theme");
      if (stored === "light" || stored === "dark") return stored;
    } catch { /* Device preference still works when storage is blocked. */ }
    return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);
  useEffect(() => {
    const query = window.matchMedia?.("(prefers-color-scheme: light)");
    if (!query) return;
    const follow = (event: MediaQueryListEvent) => {
      let stored: string | null = null;
      try { stored = localStorage.getItem("switchwise-theme"); } catch { /* Keep following the device. */ }
      if (stored !== "light" && stored !== "dark") setTheme(event.matches ? "light" : "dark");
    };
    query.addEventListener("change", follow);
    return () => query.removeEventListener("change", follow);
  }, []);
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try { localStorage.setItem("switchwise-theme", next); } catch { /* A session-only choice is still useful. */ }
  };
  return { theme, toggle };
}

export function ThemeButton({ theme, toggle }: { theme: "light" | "dark"; toggle: () => void }) {
  const next = theme === "dark" ? "day" : "night";
  return <button type="button" className="theme-btn" onClick={toggle} aria-label={`Switch to ${next} mode`} title={`Use ${next} mode`}>
    {theme === "dark" ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8L6 18M18 6l1.8-1.8"/></svg> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/></svg>}
  </button>;
}
