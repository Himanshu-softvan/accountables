The product specification is [docs/spec.md](spec.md). The original MVP intent and build plan are archived in [docs/changes/mvp/intent.md](changes/mvp/intent.md) and [docs/changes/mvp/plan.md](changes/mvp/plan.md).

Three dashboard-and-pipeline mockups are available in `docs/mockups/` as Concept 1, Concept 2, and Concept 3, with 1440x900 Playwright screenshots beside them.

Concept 2 - Forecast has been selected as the implementation reference and recorded in `docs/spec.md`.

The MVP build plan is archived in [docs/changes/mvp/plan.md](changes/mvp/plan.md).

The MVP implementation is complete: the React/Vite frontend, FastAPI/SQLite backend, sample seed, CRUD surfaces, Dashboard, timelines, and Pipeline have been added. Run `npm run dev` for local development and `npm test` for all tests. The final `npm test` run passes: 7 backend pytest tests, 1 frontend Vitest test, and 2 Playwright end-to-end tests.

The Concept 2 mockup visual check was completed at 1440x900. The Dashboard and Pipeline screenshots are in `docs/mockups/accountable-dashboard-current.png` and `docs/mockups/accountable-pipeline-current.png`. The Dashboard period control and closed-stage Pipeline counts were corrected during the check.

The six selected review findings were addressed: reopened deals preserve close dates, organization delete previews match unlink behavior, Dashboard charts use API data, Deals use the required default sort, Pipeline drops support exact card positions, and activity timelines support editing and deletion.

The repository check harness now provides `npm run check`, `npm run check:quick`, and `npm run format` for formatting, linting, complexity, types, secrets, and test coverage.

The product specification is indexed by `docs/spec.md`, with product-area details in `docs/specs/`. Contributors read the summary first and then the area files relevant to their change; reviews check those area specifications.

Lefthook is installed and runs a pre-commit staged-format, lint, type, and gitleaks check. This Copilot SDK session does not expose a turn-finish Stop hook or a project edit hook API, so automatic `check:quick` after turns and `.env` edit blocking cannot be enforced by an agent hook here.

GitHub Actions runs a `check` job on every push. It scans the repository with gitleaks before setup, installs Node and uv, and runs `npm run check:quick`; it does not run Playwright end-to-end tests or upload a browser report.

Dark mode is implemented with a header toggle, persisted light/dark preference, centralized theme tokens, and theme-aware Dashboard and Pipeline surfaces. The 1440x900 light and dark screenshots for Dashboard and Pipeline are in `docs/changes/dark-mode/`.

The responsive layout now reflows the header and Dashboard at laptop, tablet, and narrow widths, while tables and the Pipeline use contained horizontal scrolling.

Final Playwright verification at 1440x900 captured Dashboard and Pipeline screenshots in both light and dark mode under `docs/changes/dark-mode/`. Responsive browser checks pass at laptop, tablet, and phone widths with no page-level horizontal overflow or console errors.

Project subagents `reviewer` and `ui-check` are available in `.github/agents/` for read-only branch review and Playwright UI checking.
