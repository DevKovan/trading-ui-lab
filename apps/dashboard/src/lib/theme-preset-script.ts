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
  return `(function(){try{var raw=localStorage.getItem(${JSON.stringify(THEME_PRESET_STORAGE_KEY)});var preset=${JSON.stringify(DEFAULT_THEME_PRESET)};if(raw){var parsed=JSON.parse(raw);if(parsed&&parsed.state&&parsed.state.preset){preset=parsed.state.preset;}}document.documentElement.setAttribute('data-theme',preset);}catch(e){}})();`;
}
