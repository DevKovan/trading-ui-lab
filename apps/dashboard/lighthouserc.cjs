const BASE_URL = "http://localhost:3000";
const PRESETS = ["neutral", "terminal", "institutional", "high-contrast", "amber"];
const MODES = ["light", "dark"];

// Every preset x mode combination as a plain URL — see
// src/lib/theme-preset-script.ts for how ?theme=&mode= drives the exact
// combination on first load, with no browser scripting needed here.
const urls = PRESETS.flatMap((preset) => MODES.map((mode) => `${BASE_URL}/?theme=${preset}&mode=${mode}`));

/** @type {import('@lhci/cli').LHCIConfig} */
module.exports = {
  ci: {
    collect: {
      url: urls,
      // `pnpm build` must run before this — startServerCommand only
      // starts what's already built, matching how the app is actually
      // served in production.
      startServerCommand: "pnpm start",
      startServerReadyPattern: "Ready in",
      startServerReadyTimeout: 30000,
      numberOfRuns: 1,
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.9 }],
        "categories:accessibility": ["error", { minScore: 0.95 }],
        "categories:best-practices": ["error", { minScore: 0.95 }],
      },
    },
    upload: {
      target: "filesystem",
      outputDir: "./.lighthouseci",
    },
  },
};
