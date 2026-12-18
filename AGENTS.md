# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: the product summary and index; read this first, then read only the area files in `docs/specs/` that the current change touches
- `docs/STANDARDS.md`: coding guidelines to follow
- `docs/TECH_STACK.md`: the stack
- `docs/BRAND.md`: the look, for UI work
- `docs/STATUS.md`: what's done so far

For each change, create `docs/changes/<branch name>/` and put that change's `intent.md` and `plan.md` in it. Keep the summary and area files that a change affects up to date in the same change.
When working on a change, read only the current change's folder under `docs/changes/<branch name>/`; do not read other change folders.

Update `docs/STATUS.md` when you finish a piece of work

## Verification

- Run `npm test` before completing a change. It runs backend pytest tests, frontend Vitest tests, and Playwright end-to-end tests.
- Run `npm run check` before completing a change. It runs formatting, ESLint, Ruff, complexity, type checking, gitleaks, unit coverage, and Playwright.
- GitHub Actions runs `npm run check:quick` on every push; local end-to-end tests use `npm run check`.
- Lefthook runs staged formatting and the lint/type/gitleaks checks before a commit. It skips tests to stay quick.
- At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`.
- Project subagents are available in `.github/agents/`: `reviewer` for read-only branch review and `ui-check` for browser UI checks.
