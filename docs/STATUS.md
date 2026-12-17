The intent is defined and reviewed with the stakeholder; the interview decisions (stage probabilities, close dates, sample data size, activity timelines, delete semantics, runtime prerequisites, database location) are recorded in `docs/intent.md`.

The MVP specification is written in `docs/spec.md`.

Three dashboard-and-pipeline mockups are available in `docs/mockups/` as Concept 1, Concept 2, and Concept 3, with 1440x900 Playwright screenshots beside them.

Concept 2 - Forecast has been selected as the implementation reference and recorded in `docs/spec.md`.

The implementation plan is written in `docs/plan.md`.

The MVP implementation is complete: the React/Vite frontend, FastAPI/SQLite backend, sample seed, CRUD surfaces, Dashboard, timelines, and Pipeline have been added. Run `npm run dev` for local development and `npm test` for all tests. The final `npm test` run passes: 5 backend pytest tests, 1 frontend Vitest test, and 2 Playwright end-to-end tests.

The Concept 2 mockup visual check was completed at 1440x900. The Dashboard and Pipeline screenshots are in `docs/mockups/accountable-dashboard-current.png` and `docs/mockups/accountable-pipeline-current.png`. The Dashboard period control and closed-stage Pipeline counts were corrected during the check.

The six selected review findings were addressed: reopened deals preserve close dates, organization delete previews match unlink behavior, Dashboard charts use API data, Deals use the required default sort, Pipeline drops support exact card positions, and activity timelines support editing and deletion.