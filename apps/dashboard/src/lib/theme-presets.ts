export interface ThemePreset {
  value: string;
  label: string;
}

/**
 * Canonical list of preset names — must match the `[data-theme="..."]`
 * blocks defined in globals.css exactly. "neutral" has no explicit CSS
 * block of its own; it's the `:root`/`.dark` fallback.
 */
export const THEME_PRESETS: ThemePreset[] = [
  { value: "neutral", label: "Neutral" },
  { value: "terminal", label: "Terminal" },
  { value: "institutional", label: "Institutional" },
  { value: "high-contrast", label: "High Contrast" },
  { value: "amber", label: "Amber" },
];

export const DEFAULT_THEME_PRESET = "neutral";
