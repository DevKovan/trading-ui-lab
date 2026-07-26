import { THEME_PRESET_STORAGE_KEY } from "./theme-preset-store";
import { DEFAULT_THEME_PRESET } from "./theme-presets";

/** The localStorage key next-themes itself uses for light/dark, by default. */
const NEXT_THEMES_STORAGE_KEY = "theme";

/**
 * Sets `data-theme` on <html> synchronously, before hydration — the same
 * flash-of-wrong-theme problem next-themes solves internally for
 * light/dark, but for the preset dimension, which next-themes itself
 * doesn't model (it only understands one "theme" string). Read from the
 * same localStorage key/shape zustand's persist middleware writes, so
 * this and the store never disagree about where the value lives.
 *
 * Also honors `?theme=<preset>&mode=<light|dark>` query params, writing
 * through to both localStorage keys (ours and next-themes') before
 * setting the DOM attributes directly. This is what lets Lighthouse CI
 * hit each of the 10 preset x mode combinations as a plain URL instead
 * of needing browser automation to click through the switcher first.
 */
export function getThemePresetInitScript(): string {
  // The try/catch wraps only the read+parse: a malformed localStorage
  // entry must still fall through to setting the default preset, not
  // skip setAttribute entirely (that was a real bug this script had —
  // setAttribute lived inside the try block, so a parse error left
  // data-theme unset instead of falling back).
  return `(function(){
var preset=${JSON.stringify(DEFAULT_THEME_PRESET)};
var params=null;
try{params=new URLSearchParams(location.search);}catch(e){}
var urlPreset=params?params.get('theme'):null;
var urlMode=params?params.get('mode'):null;
if(urlPreset){
  preset=urlPreset;
  try{localStorage.setItem(${JSON.stringify(THEME_PRESET_STORAGE_KEY)},JSON.stringify({state:{preset:urlPreset},version:0}));}catch(e){}
}else{
  try{
    var raw=localStorage.getItem(${JSON.stringify(THEME_PRESET_STORAGE_KEY)});
    if(raw){var parsed=JSON.parse(raw);if(parsed&&parsed.state&&parsed.state.preset){preset=parsed.state.preset;}}
  }catch(e){}
}
if(urlMode==='dark'||urlMode==='light'){
  try{localStorage.setItem(${JSON.stringify(NEXT_THEMES_STORAGE_KEY)},urlMode);}catch(e){}
  document.documentElement.classList.toggle('dark',urlMode==='dark');
}
document.documentElement.setAttribute('data-theme',preset);
})();`.replace(/\n/g, "");
}
