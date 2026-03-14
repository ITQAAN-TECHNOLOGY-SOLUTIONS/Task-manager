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

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [language, setLanguageState] = useState<Language>("en");
  const [primaryColor, setPrimaryColorState] = useState("#f97316"); // Default orange-500
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    
    // Theme
    const savedTheme = localStorage.getItem("theme") as Theme | null;
    const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    const initialTheme = savedTheme || systemTheme;
    setTheme(initialTheme);
    document.documentElement.classList.toggle("dark", initialTheme === "dark");

    // Language
    const savedLang = localStorage.getItem("language") as Language | null;
    if (savedLang) setLanguageState(savedLang);

    // Color
    const savedColor = localStorage.getItem("primaryColor");
    if (savedColor) {
      setPrimaryColorState(savedColor);
      document.documentElement.style.setProperty("--primary-theme-color", savedColor);
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
    document.documentElement.classList.toggle("dark", newTheme === "dark");
  };

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem("language", lang);
  };

  const setPrimaryColor = (color: string) => {
    setPrimaryColorState(color);
    localStorage.setItem("primaryColor", color);
    document.documentElement.style.setProperty("--primary-theme-color", color);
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
