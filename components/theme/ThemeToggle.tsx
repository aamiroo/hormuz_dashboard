"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useLocale } from "@/lib/i18n";

export function ThemeToggle() {
  // Initialize state from localStorage so the correct theme is applied on first render
  const [dark, setDark] = useState(() => {
    try {
      const saved = localStorage.getItem("hormuz-theme");
      const isDark = saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches);
      document.documentElement.dataset.theme = isDark ? "dark" : "light";
      return isDark;
    } catch {
      return false;
    }
  });
  const { t } = useLocale();

  useEffect(() => {
    // Sync any external changes (e.g., programmatic API) to the DOM and state
    const saved = localStorage.getItem("hormuz-theme");
    const isDark = saved === "dark" || (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    setDark(isDark);
  }, []);

  const toggle = () => {
    const next = !dark;
    document.documentElement.dataset.theme = next ? "dark" : "light";
    localStorage.setItem("hormuz-theme", next ? "dark" : "light");
    setDark(next);
  };

  return (
    <button onClick={toggle} aria-label={dark ? t("theme.light") : t("theme.dark")} className="icon-button" title={dark ? t("theme.light") : t("theme.dark")}>
      <div className="transition-transform duration-300" style={{ transform: dark ? "rotate(180deg)" : "rotate(0deg)" }}>
        {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </div>
    </button>
  );
}