import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { storageKey } from "@/config/brand";

export type Theme = "light" | "dark" | "contrast" | "system";
interface ThemeCtx {
  theme: Theme;
  setTheme: (t: Theme) => void;
}
const Ctx = createContext<ThemeCtx>({ theme: "system", setTheme: () => undefined });
const KEY = storageKey("theme");

function apply(theme: Theme): void {
  const root = document.documentElement;
  const dark = theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  root.classList.toggle("dark", dark);
  root.classList.toggle("contrast", theme === "contrast");
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => (localStorage.getItem(KEY) as Theme | null) ?? "system");
  useEffect(() => {
    apply(theme);
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => apply("system");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [theme]);
  const value = useMemo<ThemeCtx>(
    () => ({
      theme,
      setTheme: (t) => {
        localStorage.setItem(KEY, t);
        setThemeState(t);
      },
    }),
    [theme],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = (): ThemeCtx => useContext(Ctx);
