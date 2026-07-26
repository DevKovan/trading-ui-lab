"use client";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { THEME_PRESETS } from "@/lib/theme-presets";
import { useThemePresetStore } from "@/lib/theme-preset-store";

export function ThemeSwitcher() {
  const preset = useThemePresetStore((s) => s.preset);
  const setPreset = useThemePresetStore((s) => s.setPreset);

  return (
    <div className="flex items-center gap-2">
      <div role="group" aria-label="Color theme" className="flex gap-1 rounded-md border border-input p-1">
        {THEME_PRESETS.map((option) => (
          <Button
            key={option.value}
            type="button"
            size="sm"
            variant={preset === option.value ? "secondary" : "ghost"}
            className="h-7 px-2 text-xs"
            aria-pressed={preset === option.value}
            onClick={() => setPreset(option.value)}
          >
            {option.label}
          </Button>
        ))}
      </div>
      <ThemeToggle />
    </div>
  );
}
