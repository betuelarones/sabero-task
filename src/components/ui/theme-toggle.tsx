"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { themeStorageKey, type Theme } from "@/lib/theme";

const themeChanged = "sabero-theme-changed";

function getTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function getServerTheme(): Theme {
  return "light";
}

function subscribe(onChange: () => void) {
  function syncFromStorage(event: StorageEvent) {
    if (event.key !== themeStorageKey && event.key !== null) return;
    document.documentElement.dataset.theme = event.newValue === "dark" ? "dark" : "light";
    onChange();
  }

  window.addEventListener(themeChanged, onChange);
  window.addEventListener("storage", syncFromStorage);
  return () => {
    window.removeEventListener(themeChanged, onChange);
    window.removeEventListener("storage", syncFromStorage);
  };
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getTheme, getServerTheme);
  const isDark = theme === "dark";
  const label = isDark ? "Activar modo claro" : "Activar modo oscuro";

  function toggleTheme() {
    const nextTheme = isDark ? "light" : "dark";
    document.documentElement.dataset.theme = nextTheme;
    try {
      localStorage.setItem(themeStorageKey, nextTheme);
    } catch {
      // The current page can switch themes even if storage is unavailable.
    }
    window.dispatchEvent(new Event(themeChanged));
  }

  return (
    <button type="button" className="icon-button sidebar-theme-toggle" aria-label={label}
      title={label} onClick={toggleTheme}>
      {isDark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </button>
  );
}
