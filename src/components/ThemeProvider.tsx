"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { translations, Language, TranslationKey } from "@/lib/translations";

type Theme = "light" | "dark";

type ThemeContextType = {
  theme: Theme;
  language: Language;
  primaryColor: string;
  toggleTheme: () => void;
  setLanguage: (lang: Language) => void;
  setPrimaryColor: (color: string) => void;
  t: (key: TranslationKey) => string;
};

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// Read theme from localStorage synchronously before React renders
// This prevents flash of wrong theme (FOUC) on page refresh
function getInitialTheme(): Theme {
  if (typeof window === "undefined") return "light";
  const saved = localStorage.getItem("theme") as Theme | null;
  if (saved === "dark" || saved === "light") return saved;
  // Nothing chosen yet: follow the computer's own light/dark setting
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function getInitialLanguage(): Language {
  if (typeof window === "undefined") return "en";
  return (localStorage.getItem("language") as Language | null) || "en";
}

const DEFAULT_COLOR = "#166534";
const isHexColor = (value: string) => /^#[0-9a-f]{6}$/i.test(value);

function getInitialColor(): string {
  if (typeof window === "undefined") return DEFAULT_COLOR;
  const savedColor = localStorage.getItem("primaryColor");
  return savedColor && isHexColor(savedColor) ? savedColor : DEFAULT_COLOR;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);
  const [primaryColor, setPrimaryColorState] = useState<string>(getInitialColor);

  // Apply theme class and CSS variable immediately on mount / when they change
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    // Only apply complete colors, so typing "#12" in the text box doesn't break the page
    if (isHexColor(primaryColor)) {
      document.documentElement.style.setProperty("--primary-theme-color", primaryColor);
    }
  }, [primaryColor]);

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
  };

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("language", lang);
  };

  const setPrimaryColor = (color: string) => {
    setPrimaryColorState(color);
    if (isHexColor(color)) localStorage.setItem("primaryColor", color);
  };

  const t = (key: TranslationKey): string => {
    return translations[language][key] || key;
  };

  return (
    <ThemeContext.Provider value={{
      theme,
      language,
      primaryColor,
      toggleTheme,
      setLanguage,
      setPrimaryColor,
      t
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
