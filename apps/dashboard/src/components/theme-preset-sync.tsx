"use client";

import { useEffect } from "react";
import { useThemePresetStore } from "@/lib/theme-preset-store";

/**
 * Keeps <html data-theme="..."> in sync with the store after mount. The
 * inline script in the layout handles the pre-hydration value (no
 * flash); this handles every change after that, e.g. clicking a preset
 * button in the switcher.
 */
export function ThemePresetSync() {
  const preset = useThemePresetStore((s) => s.preset);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", preset);
  }, [preset]);

  return null;
}
