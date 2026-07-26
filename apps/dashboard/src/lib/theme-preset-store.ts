import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_THEME_PRESET } from "./theme-presets";

export const THEME_PRESET_STORAGE_KEY = "trading-ui-lab-theme-preset";

interface ThemePresetState {
  preset: string;
  setPreset: (preset: string) => void;
}

export const useThemePresetStore = create<ThemePresetState>()(
  persist(
    (set) => ({
      preset: DEFAULT_THEME_PRESET,
      setPreset: (preset) => set({ preset }),
    }),
    { name: THEME_PRESET_STORAGE_KEY },
  ),
);
