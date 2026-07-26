import { THEME_PRESET_STORAGE_KEY } from "./theme-preset-store";
import { DEFAULT_THEME_PRESET } from "./theme-presets";

/**
 * Sets `data-theme` on <html> synchronously, before hydration — the same
 * flash-of-wrong-theme problem next-themes solves internally for
 * light/dark, but for the preset dimension, which next-themes itself
 * doesn't model (it only understands one "theme" string). Read from the
 * same localStorage key/shape zustand's persist middleware writes, so
 * this and the store never disagree about where the value lives.
 */
export function getThemePresetInitScript(): string {
  // The try/catch wraps only the read+parse: a malformed localStorage
  // entry must still fall through to setting the default preset, not
  // skip setAttribute entirely (that was a real bug this script had —
  // setAttribute lived inside the try block, so a parse error left
  // data-theme unset instead of falling back).
  return `(function(){var preset=${JSON.stringify(DEFAULT_THEME_PRESET)};try{var raw=localStorage.getItem(${JSON.stringify(THEME_PRESET_STORAGE_KEY)});if(raw){var parsed=JSON.parse(raw);if(parsed&&parsed.state&&parsed.state.preset){preset=parsed.state.preset;}}}catch(e){}document.documentElement.setAttribute('data-theme',preset);})();`;
}
