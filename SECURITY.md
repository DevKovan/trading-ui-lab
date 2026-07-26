# Security

## Known `pnpm audit` exceptions

Run: 2026-07-26. `pnpm audit` reports 29 advisories (1 critical, 11 high,
15 moderate, 2 low), documented here per `security-reviewer`'s own rule
("clean, or documented exceptions with a reason and a re-check date —
never a silently ignored advisory") rather than left unaddressed.

### Next.js 14.2.35 (11 high, 6 moderate, 2 low)

`14.2.35` is the latest patch release on the 14.x line — none of these
advisories have a 14.x backport; the fix for all of them requires
upgrading to `>=15.5.16` (Next 15). That's a major-version upgrade
(Next 15's App Router changes async request APIs, among other breaking
changes) that needs its own dedicated testing pass across every route,
not something to fold into an unrelated change.

**Exception reason:** upgrading now, mid theming/agent-workflow work, was
judged too risky to do unprompted — it could silently break the working
order book demo in ways this pass isn't set up to catch. Deferred as its
own tracked piece of work.

**Re-check date:** next time `apps/dashboard` gets a dedicated
infrastructure pass, or 2026-09-01, whichever comes first.

### Vitest 2.1.9 (1 critical)

Critical advisory: the Vitest UI dev server (`vitest --ui`) can be made
to read/execute arbitrary files. This repo's test scripts only ever run
`vitest run` — the UI server is never started in this codebase, in CI,
or locally — so the vulnerable code path isn't reachable here. Still
worth fixing properly: the patch is Vitest `>=3.2.6` (a major-version
bump from the pinned 2.x, matching `ws-resilient-socket`'s original
setup), which needs its own verification pass across all four packages
that depend on it.

**Exception reason:** unreachable vulnerable code path (no `--ui` usage
anywhere in this repo) makes this low real-world risk despite the
"critical" label; deferred rather than rushed through untested.

**Re-check date:** same as above.

### Transitive dev-tooling advisories (PostCSS, Vite, esbuild, launch-editor)

All transitive dependencies of `tailwindcss`/`vitest`'s own tooling, not
runtime application code, and not reachable through anything this app
serves to a real user. Will very likely resolve on their own once the
two upgrades above land.
