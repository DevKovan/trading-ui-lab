import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { contrastRatio, parseHsl, WCAG_AA_NORMAL_TEXT } from "../lib/contrast";

const GLOBALS_CSS_PATH = fileURLToPath(new URL("./globals.css", import.meta.url));

type TokenBlock = Record<string, string>;

function parseThemeBlocks(css: string): Record<string, TokenBlock> {
  const blocks: Record<string, TokenBlock> = {};
  const blockRegex = /(:root|\.dark|\[data-theme="[^"]+"\](?:\.dark)?)\s*\{([^}]*)\}/g;
  let blockMatch: RegExpExecArray | null;
  while ((blockMatch = blockRegex.exec(css))) {
    const selector = blockMatch[1]!;
    const body = blockMatch[2]!;
    const tokens: TokenBlock = {};
    const declRegex = /--([\w-]+):\s*([^;]+);/g;
    let declMatch: RegExpExecArray | null;
    while ((declMatch = declRegex.exec(body))) {
      tokens[declMatch[1]!] = declMatch[2]!.trim();
    }
    if (Object.keys(tokens).length > 0) {
      blocks[selector] ??= {};
      Object.assign(blocks[selector], tokens);
    }
  }
  return blocks;
}

const PRESETS = ["neutral", "terminal", "institutional", "high-contrast", "amber"] as const;
const MODES = ["light", "dark"] as const;

function selectorFor(preset: (typeof PRESETS)[number], mode: (typeof MODES)[number]): string {
  if (preset === "neutral") {
    return mode === "dark" ? ".dark" : ":root";
  }
  return mode === "dark" ? `[data-theme="${preset}"].dark` : `[data-theme="${preset}"]`;
}

// Every text-bearing foreground/background token pair every preset defines.
const TOKEN_PAIRS: [string, string][] = [
  ["background", "foreground"],
  ["card", "card-foreground"],
  ["popover", "popover-foreground"],
  ["primary", "primary-foreground"],
  ["secondary", "secondary-foreground"],
  ["muted", "muted-foreground"],
  ["accent", "accent-foreground"],
  ["destructive", "destructive-foreground"],
  ["bid", "bid-foreground"],
  ["ask", "ask-foreground"],
  ["warning", "warning-foreground"],
];

describe("theme token contrast (WCAG AA, computed directly from globals.css)", () => {
  const css = readFileSync(GLOBALS_CSS_PATH, "utf-8");
  const blocks = parseThemeBlocks(css);

  it("found all 10 preset x mode blocks", () => {
    for (const preset of PRESETS) {
      for (const mode of MODES) {
        expect(blocks[selectorFor(preset, mode)], `missing block for ${preset}/${mode}`).toBeDefined();
      }
    }
  });

  for (const preset of PRESETS) {
    for (const mode of MODES) {
      it(`${preset} (${mode}) meets ${WCAG_AA_NORMAL_TEXT}:1 on every foreground/background pair`, () => {
        const tokens = blocks[selectorFor(preset, mode)]!;

        for (const [bg, fg] of TOKEN_PAIRS) {
          const ratio = contrastRatio(parseHsl(tokens[bg]!), parseHsl(tokens[fg]!));
          expect
            .soft(ratio, `--${fg} on --${bg} is ${ratio.toFixed(2)}:1, needs ${WCAG_AA_NORMAL_TEXT}:1`)
            .toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT);
        }
      });
    }
  }
});
