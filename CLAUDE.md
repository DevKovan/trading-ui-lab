# Trading UI Lab — repo notes for Claude

## Verification: automated tests, not live manual poking (non-negotiable)

Before calling any UI-facing change done, verification MUST come from
automated tests committed to the repo — Vitest unit/integration tests,
Storybook interaction (play-function) tests, and Playwright e2e specs —
not from manually driving a live dev server (via the claude-in-chrome
extension or an ad-hoc script) as the primary check.

**Why:** live manual checks burn tokens on every iteration and don't
leave anything behind — the next change can silently reintroduce the
same bug. Concretely, on this repo: the claude-in-chrome extension's CDP
screenshot tool has been observed to render stale/faded pixels for a
rapidly-updating region even though the real DOM/computed styles were
correct (see `.claude/agents/ui-ux-reviewer.md`, which already documents
this and mandates a plain Playwright script instead). Separately, a
grid-stretch layout change was "confirmed" by running unit tests and
typecheck only, without an automated layout assertion — it shipped a real
page-stretch regression that a codified test (checking `document.
documentElement.scrollHeight` against `window.innerHeight`, or checking a
scroll container's `scrollHeight` vs `clientHeight`) would have caught
immediately and would keep catching on every future change.

**How to apply:**
- Any layout invariant worth stating out loud ("this panel scrolls
  internally instead of growing the page", "these two panels stay the
  same height") gets a Playwright assertion that checks it directly —
  not a one-off screenshot inspection.
- A live dev server + manual screenshot/DOM query is fine for your own
  mid-task debugging (figuring out *why* something looks wrong), but is
  never sufficient justification on its own to report a fix as verified.
  Convert what you learn into a test before reporting done.
- This applies to every new component/page, not just ones that feel
  visually risky — the whole point is not needing to judge that in
  advance.

## No em dashes in user-facing text

Don't use the em dash (—) in any string a user actually sees — page copy,
headings, button/link labels, tooltips, error messages, placeholder text.
Use a period, comma, colon, parenthetical, or a plain hyphen instead,
whichever actually fits the sentence.

**Why:** flagged directly as a readability/style preference for this
product's UI copy.

**How to apply:** this is about rendered text, not source code — doc
comments and code-comment prose elsewhere in this repo already use em
dashes heavily and are unaffected; don't go rewrite those. Scope any
cleanup pass to `.tsx`/`.ts` string literals and JSX text content that
actually reaches the screen.
