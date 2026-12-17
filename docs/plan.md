# Accountable MVP Build Plan

This plan implements `docs/intent.md` and `docs/spec.md`. It does not change product scope or replace a conflict in the documents. When documents disagree, the intent wins; for delete behavior, the explicit delete matrix in the spec is the implementation rule unless a later approved decision changes it.

## Files that change

### Root setup

- `package.json` - npm workspaces and `dev`, `seed`, `test`, and supporting scripts.
- `package-lock.json` - npm dependency lockfile.
- `pyproject.toml` - backend and Python test dependencies.
- `uv.lock` - uv lockfile.
- `.gitignore` - local database, caches, build output, test reports, and environment files.
- `docs/STATUS.md` - implementation status and run instructions.

### Backend

- `backend/` - FastAPI app, SQLite configuration, SQLAlchemy Core models or table definitions, seed/reset service, Pydantic request/response validation, API routes, dashboard calculations, timeline queries, and delete preview/execution.
- `backend/accountables.db` - runtime SQLite file, created next to the backend and not committed.
- `backend/tests/` - pytest unit and integration tests.

### Frontend

- `frontend/` - React and TypeScript Vite application.
- `frontend/src/` - API client, shared types, routes, navigation, layouts, table, form, detail, timeline, Dashboard, and Pipeline components.
- `frontend/src/styles/` - brand theme and responsive desktop styling.
- `frontend/src/test/` - Vitest unit tests and test setup.
- `frontend/public/` - any static assets; Fontsource dependencies must be bundled rather than fetched at runtime.

### End-to-end tests

- `e2e/` - Playwright Test configuration and browser scenarios.
- `playwright.config.ts` - local application startup and isolated test database settings.

## Order of work

### Phase 1: Project foundations

1. Create the root npm workspace, frontend Vite workspace, FastAPI/uv backend, and test directories.
2. Configure development and test commands, including:
   - `npm run dev` starts frontend and backend.
   - `npm run seed` resets sample data.
   - `npm test` runs backend, frontend, and browser tests.
3. Configure an isolated backend test database and a separate runtime SQLite database file inside `backend/`.
4. Add the local Fontsource packages and the Accountable color, font, surface, spacing, and tone theme.
5. Build the Application shell and Concept 2-style horizontal navigation. Dashboard is the default route.

### Phase 2: Database and seed model

1. Define SQLAlchemy Core tables for organizations, contacts, deals, activities, and deal stage changes.
2. Add timestamps, foreign keys, stage/probability fields, pipeline position, follow-up fields, and indexes needed by searches and timelines.
3. Add migrations or an explicit local schema-initialization path for a new database.
4. Implement seed data with:
   - 6 organizations
   - 30 contacts
   - 72 deals
   - 20 activities
   - every status and stage
   - recent and historical wins/losses
   - late deals and hand-set probabilities
   - overdue, due-today, upcoming, and completed follow-ups
5. Implement `seed` as a confirmation-gated command and verify that it never targets the test database.

### Phase 3: Backend domain rules

1. Implement organization, contact, deal, activity, and stage-change JSON endpoints.
2. Centralize stage changes so every entry point applies probability, close date, Customer-status, and timeline rules consistently.
3. Implement validation for required fields, email format, non-negative value, probability range, and fixed stage names.
4. Implement linked-record counts and the delete confirmation preview.
5. Implement permanent delete behavior from the explicit spec matrix:
   - organization deletion retains contacts and deals but clears links
   - contact deletion retains deals and clears the main contact
   - deal deletion removes deal activities and stage changes
   - activity deletion removes only the activity
6. Implement timeline aggregation in newest-first order.
7. Implement follow-up and Dashboard period calculations.

### Phase 4: Shared frontend interactions

1. Create typed API hooks or services and normalized loading/error states.
2. Implement reusable modal, form, confirmation, toast, empty state, and field validation components.
3. Implement a reusable mature data-table component for search, sorting, counts, and edit/delete actions.
4. Implement record forms and detail pages.
5. Ensure each mutation refreshes or invalidates the affected table, detail, Dashboard, and Pipeline data.

### Phase 5: Three record screens and detail routes

1. Build Organizations table, add/edit form, delete confirmation, and detail page.
2. Build Contacts table, search, status filters with counts, add/edit form, delete confirmation, and detail/timeline page.
3. Build Deals table, search, sorting, late indicators, add/edit form, delete confirmation, and detail/timeline page.
4. Add organization and contact relationship pickers and open-record navigation.

### Phase 6: Activities and timelines

1. Add note, call, and email creation from contact and deal detail pages.
2. Add date/time, follow-up date, and done controls.
3. Add activity editing and deletion.
4. Merge activities and stage changes into deal timelines.
5. Merge contact-owned activities and main-contact deal history into contact timelines.
6. Enforce newest-first ordering and prevent stage-change editing/deletion.

### Phase 7: Dashboard

1. Build the Concept 2 Dashboard layout: KPI cards, period selector, charts, funnel, follow-ups, and recent activity.
2. Implement quarter-to-date, year-to-date, last-quarter, and last-year period calculations.
3. Add the line chart for running revenue won and the bar chart for won deals by week/month.
4. Add the open-stage funnel and open/expected pipeline figures.
5. Add newest-first recent activity and overdue/upcoming follow-ups.
6. Add follow-up done/not-done controls and verify Dashboard refresh after mutation.

### Phase 8: Pipeline

1. Build six fixed stage columns and card layout.
2. Add board and column open-value and expected-revenue totals.
3. Implement mature drag-and-drop support across stages and within a column.
4. Persist exact card position on every cross-column or within-column move.
5. Centralize stage-change handling to update probability, close date, contact status, timeline, and totals.
6. Support adding a deal directly at the selected column stage.
7. Style late cards and this-quarter-only handling for closed-stage columns.

### Phase 9: Verification and visual completion

1. Run backend, frontend, and browser tests as each behavior is completed.
2. Compare every screen with Concept 2 and the brand at 1440x900 and 1280x800.
3. Fix layout, accessibility, contrast, console, persistence, and browser-routing issues.
4. Run `npm test` until backend, frontend, and Playwright suites pass.
5. Finish `docs/STATUS.md` with setup, run, seed, test, and current implementation status.

## Risks

- **Spec conflict:** the concern at the top of `docs/spec.md` says organization deletion deletes contacts and deals, while its explicit deletion table says organization deletion retains and unlinks them. Phase 3 follows the later, explicit matrix. This must be reconciled before implementation if stakeholders require cascade deletion.
- **Probability semantics:** manual probability must survive ordinary edits and card reordering but reset on stage changes. One domain service must own this rule to prevent Pipeline and form behavior from diverging.
- **Pipeline ordering:** cross-column and same-column drops can create duplicate or skipped positions. Move operations must calculate and persist the complete destination column order or a stable numeric position in one transaction.
- **Delete data loss:** organization, contact, and deal deletes affect several linked tables. Preview and execution must calculate the same counts and use a database transaction.
- **Time and date boundaries:** close dates, quarter/year periods, first/last week, late status, and follow-ups depend on the computer's local date. All calculations should use a shared date utility and UTC/date-only rules where appropriate.
- **Won/Lost closing:** moving a deal to Won or Lost may update close date and customer status, while reopening must preserve close date and probability behavior. The domain service must handle both paths.
- **Seed/test isolation:** resets and tests must never share the runtime database. Test configuration must set a separate SQLite path.
- **Chart and table size:** 72+ deals and 30+ contacts must remain usable at 1280x800. The board needs horizontal containment and tables need fixed or sticky headers.
- **Offline assets:** Fontsource packages and chart/table/drag libraries must be local and bundled. The app must make no Google Fonts or runtime CDN requests.
- **Local command reliability:** `npm run dev` must start uv/Python and Vite consistently on Mac, Linux, and Windows. Cross-platform process scripts or a popular process runner should avoid shell-only syntax.
- **Browser verification:** unit and API tests cannot prove visual quality or real drag behavior. Playwright and a manual browser walkthrough remain required.

## Proof

### Backend unit and integration tests

- Schema initialization creates the SQLite tables and seed state.
- Seed data contains 6 organizations, 30 contacts, 72 deals, 20 activities, every status, every stage, late deals, hand-set probabilities, and follow-up states.
- Organization, contact, deal, and activity create/update/read behavior is validated.
- Required fields and invalid email/value/probability inputs return field-level failures.
- Moving between all stage pairs applies the usual probability.
- Moving to Won or Lost sets close date to today.
- Moving to Won changes the main contact to Customer.
- Creating and reopening Won/Lost deals follows close-date and probability rules.
- Editing a deal does not reset an untouched hand-set probability.
- Moving within a column does not change probability or create a stage-change record.
- Every stage change creates one correctly labeled timeline entry.
- Timeline and recent-activity queries return newest first and exclude deleted linked records.
- Organization deletion previews and clears organization links while retaining and unlinking contacts/deals.
- Contact deletion previews and clears deal main-contact links while deleting contact activities.
- Deal deletion removes deal activities and stage changes.
- Activity deletion affects only the activity.
- Quarter, year, last-quarter, and last-year period boundaries are correct.
- Won revenue, deals won, win rate, open pipeline, expected revenue, line/bar chart points, funnel, overdue follow-ups, and upcoming follow-ups match database records.
- `npm run seed` replaces runtime sample data and leaves the test database unchanged.

### Frontend unit tests

- Concept 2 application shell renders the five routes and Dashboard default.
- Search filters table text case-insensitively.
- Clicking a table heading sorts ascending and then descending.
- Organizations, Contacts, and Deals show the correct default sorting and row counts.
- Contact status filters combine with search and show counts.
- Contact and deal forms validate required fields and email format.
- Activity form defaults to Note and current date/time.
- Follow-up done/reopened controls update the presented state.
- Late deals show a late label and day count only for open deals past close date.
- Deal probability is preserved during edit and card reordering and resets after a stage change.
- Pipeline columns show open value and expected revenue, including live move totals.
- Pipeline within-column and cross-column moves send the complete destination order.
- Dashboard period switching updates the selected period and requested figures.
- Delete confirmations show linked-record counts and only delete after confirmation.

### Playwright end-to-end tests

- Start the app with an isolated test database and no externally running services.
- Land on the Dashboard with sample data and no browser console errors.
- Navigate every section at 1440x900 and 1280x800.
- Add, search, sort, edit, refresh, and delete an organization.
- Add, search, filter, sort, edit, refresh, and delete a contact.
- Add, search, sort, edit, move, refresh, and delete a deal.
- Verify delete confirmation counts and permanent cascade/unlink behavior.
- Open organization, contact, and deal detail pages and verify linked records.
- Log, edit, complete, reopen, and delete activities and follow-ups.
- Verify deal timelines show newest-first activities and stage changes.
- Verify contact timelines include main-contact deal history.
- Drag a deal between every relevant stage and verify stage, probability, close date, and Customer status.
- Drag a deal within a stage to the top and bottom and persist the order after refresh.
- Add a new deal directly into a selected pipeline column.
- Verify late cards and table indicators.
- Verify board and column totals update immediately and after refresh.
- Switch Dashboard periods and verify won, line/bar, funnel, activity, and follow-up output.
- Mark a follow-up done on the Dashboard and verify it leaves open follow-ups.
- Mark a deal Won and verify Dashboard won figures and timeline update.
- Restart the app and verify that all CRUD and Pipeline changes persist.
- Run `npm run seed` and verify that sample data returns.
- Complete a manual end-to-end salesperson walkthrough in a real browser, inspect every screen visually, and check the browser console.
