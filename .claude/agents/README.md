# Agentic development workflow

This directory defines the subagents used to build and review this
repository with Claude Code. It's here for two reasons: it's how the work
actually got done, and it's itself part of the portfolio — if you're
evaluating this repo, this file is meant to be read, not just executed.

## The idea

One agent implements. Several narrow agents review. Nothing merges until
the relevant reviewers pass. This is the same shape as a human team's PR
process — an implementor and a set of specialized reviewers who each
check one dimension — just made explicit and repeatable instead of
happening implicitly in one person's head.

## The agents

| Agent | Role | Model |
|---|---|---|
| [`implementor`](./implementor.md) | Builds features per `PLAN.md`, one commit per reviewable idea | Sonnet |
| [`ui-ux-reviewer`](./ui-ux-reviewer.md) | Visual consistency, states, responsiveness, theme correctness | Sonnet |
| [`performance-reviewer`](./performance-reviewer.md) | Core Web Vitals, bundle size, re-renders, correct pattern use | Sonnet |
| [`security-reviewer`](./security-reviewer.md) | Secrets, dependency audit, unsafe rendering, CSP, key handling | Opus |
| [`accessibility-reviewer`](./accessibility-reviewer.md) | axe-core, keyboard nav, focus management, screen-reader labels | Sonnet |
| [`test-coverage-reviewer`](./test-coverage-reviewer.md) | Storybook coverage, interaction tests, coverage thresholds, E2E | Haiku |

**Why the models differ.** Model choice tracks the cost of a wrong
answer and the kind of reasoning the job needs, not a uniform default:

- `security-reviewer` runs on the strongest model available (Opus). A
  missed vulnerability is the most expensive kind of miss this workflow
  can make, and the review requires judgment calls ("is this ambiguous
  case actually safe?") rather than pattern-matching against a checklist.
- `test-coverage-reviewer` runs on the cheapest model (Haiku) because its
  job really is enumeration: does a story file exist, does coverage meet
  a number, does a spec file exist for a route. That's a directory-diff
  problem, not a reasoning problem — paying for a bigger model buys
  nothing here.
- Everything else (`implementor` and the remaining three reviewers) runs
  on Sonnet: real judgment calls (does this look coherent, is this
  actually the established performance pattern, is this genuinely
  accessible) that don't rise to security's stakes but are more than
  checklist-matching.

## How a unit of work moves through this

1. **`implementor`** builds one reviewable unit — a store, a component, a
   wiring commit, docs — following the existing commit convention (plain
   sentences, no `feat:`/`fix:` prefixes).
2. **The relevant reviewers run** — not all of them, every time. A pure
   copy change doesn't need `performance-reviewer`; a new WS ingestion
   path doesn't need `test-coverage-reviewer` if no new component landed
   with it. Judgment about which reviewers apply is itself part of the
   workflow, not a fixed gate list.
3. **Each reviewer reports pass/fail per its own checklist** — not prose,
   not a vibe. See each agent's file for its exact checklist.
4. **Only after the applicable reviewers pass does the work get
   committed** (or, if it's already committed pending review, does it get
   considered part of the accepted history rather than a to-be-revisited
   patch).
5. **Real bugs found during review get fixed and committed as their own
   step**, described honestly — not silently squashed into the commit
   that introduced them. The history should show what actually happened.

## Why this is worth doing at all

Any single agent — or single person — reviewing their own implementation
tends to rubber-stamp it: the mental model that wrote the code is the
same one checking it, so the same blind spots apply twice. Splitting
review into narrow, differently-scoped passes (visual, performance,
security, accessibility, test coverage) catches more than one generalist
pass would, for the same reason a human team's specialized reviewers
catch more than a single self-review — and writing the criteria down
per-agent, in advance, means "pass" means something concrete instead of
"looked fine to me."
