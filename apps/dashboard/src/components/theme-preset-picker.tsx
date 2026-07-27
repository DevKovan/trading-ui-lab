"use client";

import { THEME_PRESETS } from "@/lib/theme-presets";
import { useThemePresetStore } from "@/lib/theme-preset-store";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

/**
 * Two representative colors per preset — background and primary/accent,
 * matched to each preset's own light-mode tokens in globals.css rather
 * than guessed, so the swatch actually looks like the theme it selects.
 */
const PRESET_SWATCHES: Record<string, [string, string]> = {
  neutral: ["#ffffff", "#18181b"],
  terminal: ["#e8f5e9", "#1b5e20"],
  institutional: ["#eef4fc", "#1d5fd6"],
  "high-contrast": ["#ffffff", "#000000"],
  amber: ["#fdf6ec", "#a8580d"],
};

export function ThemePresetPicker() {
  const preset = useThemePresetStore((s) => s.preset);
  const setPreset = useThemePresetStore((s) => s.setPreset);

  return (
    <TooltipProvider delayDuration={150}>
      <div role="radiogroup" aria-label="Color theme" className="flex flex-wrap gap-2.5">
        {THEME_PRESETS.map((option) => {
          const [a, b] = PRESET_SWATCHES[option.value] ?? ["#999999", "#cccccc"];
          const active = preset === option.value;
          return (
            <Tooltip key={option.value}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={option.label}
                  onClick={() => setPreset(option.value)}
                  className={cn(
                    "h-7 w-7 shrink-0 rounded-full ring-offset-2 ring-offset-popover transition-shadow",
                    active ? "ring-2 ring-ring" : "hover:ring-2 hover:ring-border",
                  )}
                  style={{ background: `linear-gradient(135deg, ${a} 50%, ${b} 50%)` }}
                />
              </TooltipTrigger>
              <TooltipContent>{option.label}</TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </TooltipProvider>
  );
}
