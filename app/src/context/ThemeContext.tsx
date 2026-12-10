"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/pages/api/api-client";
import { getSession } from "@/services/auth-session";

type Appearance = { theme: "light" | "dark"; dimMode: boolean };
const defaults: Appearance = { theme: "dark", dimMode: false };
const ThemeContext = createContext<(Appearance & {
  toggleTheme: () => void;
}) | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const userId = useAuth().user?.id;
  const [appearance, setAppearance] = useState(defaults);

  useEffect(() => {
    let active = true;
    setAppearance(defaults);
    if (userId) {
      void api.preferences.get().then(({ data }) => {
        if (!active || !data?.preferences) return;
        setAppearance({
          theme: data.preferences.theme === "light" ? "light" : "dark",
          dimMode: Boolean(data.preferences.dimMode),
        });
      });
    }
    return () => { active = false; };
  }, [userId]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", appearance.theme === "dark");
    document.documentElement.classList.toggle("dim", appearance.dimMode);
  }, [appearance]);

  async function updateAppearance(change: Partial<Appearance>) {
    if (!userId) return;
    const { data } = await api.preferences.update(change);
    if (getSession()?.user.id !== userId) return;
    if (!data) return;
    setAppearance((current) => ({ ...current, ...change }));
  }

  return (
    <ThemeContext.Provider value={{
      ...appearance,
      toggleTheme: () => void updateAppearance({ theme: appearance.theme === "dark" ? "light" : "dark" }),
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside ThemeProvider");
  return context;
}
