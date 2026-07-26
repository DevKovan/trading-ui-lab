// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { getThemePresetInitScript } from "./theme-preset-script";
import { THEME_PRESET_STORAGE_KEY } from "./theme-preset-store";
import { DEFAULT_THEME_PRESET } from "./theme-presets";

function runInitScript() {
  // eslint-disable-next-line @typescript-eslint/no-implied-eval -- exercising the exact string injected into <script> in the real layout.
  new Function(getThemePresetInitScript())();
}

describe("getThemePresetInitScript", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.classList.remove("dark");
    window.history.pushState({}, "", "/");
  });

  it("falls back to the default preset when nothing is persisted", () => {
    runInitScript();
    expect(document.documentElement.getAttribute("data-theme")).toBe(DEFAULT_THEME_PRESET);
  });

  it("reads the exact key/shape zustand's persist middleware writes", () => {
    localStorage.setItem(THEME_PRESET_STORAGE_KEY, JSON.stringify({ state: { preset: "institutional" }, version: 0 }));

    runInitScript();

    expect(document.documentElement.getAttribute("data-theme")).toBe("institutional");
  });

  it("falls back to the default preset instead of throwing on malformed storage", () => {
    localStorage.setItem(THEME_PRESET_STORAGE_KEY, "{not valid json");

    expect(() => runInitScript()).not.toThrow();
    expect(document.documentElement.getAttribute("data-theme")).toBe(DEFAULT_THEME_PRESET);
  });

  it("applies ?theme=&mode= query params, for driving Lighthouse against a fixed combination", () => {
    window.history.pushState({}, "", "/?theme=terminal&mode=dark");

    runInitScript();

    expect(document.documentElement.getAttribute("data-theme")).toBe("terminal");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(localStorage.getItem("theme")).toBe("dark");
  });

  it("URL params take precedence over persisted storage", () => {
    localStorage.setItem(THEME_PRESET_STORAGE_KEY, JSON.stringify({ state: { preset: "amber" }, version: 0 }));
    window.history.pushState({}, "", "/?theme=high-contrast&mode=light");

    runInitScript();

    expect(document.documentElement.getAttribute("data-theme")).toBe("high-contrast");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});
