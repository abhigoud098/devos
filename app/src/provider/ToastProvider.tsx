"use client";

import { Toaster } from "sonner";
import { useTheme } from "@/context/ThemeContext";

export function ToastProvider() {
  const { theme } = useTheme();
  return (
    <Toaster
      theme={theme}
      position="top-right"
      offset={24}
      mobileOffset={{ top: 16, right: 16 }}
      closeButton
      richColors
    />
  );
}
