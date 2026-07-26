// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { THEME_PRESET_STORAGE_KEY, useThemePresetStore } from "./theme-preset-store";
import { DEFAULT_THEME_PRESET } from "./theme-presets";

describe("useThemePresetStore", () => {
  beforeEach(() => {
    localStorage.clear();
    useThemePresetStore.setState({ preset: DEFAULT_THEME_PRESET });
  });

  it("defaults to the neutral preset", () => {
    expect(useThemePresetStore.getState().preset).toBe(DEFAULT_THEME_PRESET);
  });

  it("updates preset on setPreset", () => {
    useThemePresetStore.getState().setPreset("terminal");
    expect(useThemePresetStore.getState().preset).toBe("terminal");
  });

  it("persists the preset to localStorage under the documented key/shape", () => {
    useThemePresetStore.getState().setPreset("amber");

    const raw = localStorage.getItem(THEME_PRESET_STORAGE_KEY);
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw as string);
    expect(parsed.state.preset).toBe("amber");
  });
});
