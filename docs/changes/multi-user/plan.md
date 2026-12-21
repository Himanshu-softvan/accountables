# Plan: sign-in, search and a user menu

## Files that change

Each part has exclusive ownership of its listed files. The API and app integration owner is the only owner of the two existing composition files; feature owners add or change their separate modules and tests.

### Database and authentication

- `backend/app/db.py` — Postgres connection support and attribution columns for Organizations, Contacts, Deals, and Activities while preserving SQLite test support.
- `backend/app/auth.py` — new Supabase token verification and authenticated user identity.
- `backend/app/config.py` — new environment-backed settings for `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_PUBLISHABLE_KEY`, plus the optional server-only `SUPABASE_JWT_SECRET` for HS256 tokens.
- `backend/app/migrations/` — new versioned schema migrations, run at service startup.
- `backend/app/seed.py` — keep initial sample data available for the new database.
- `backend/tests/conftest.py` — isolated SQLite fixtures and fake authenticated identities.
- `backend/tests/test_auth.py` — new token verification and unauthenticated request tests.
- `backend/tests/test_api.py` — API access control and created/updated attribution tests.
- `pyproject.toml`, `uv.lock` — only if a Postgres driver or other necessary backend dependency is required; justify any addition.

The implementation adds `psycopg[binary]` for PostgreSQL connectivity, `PyJWT[crypto]` for verifying Supabase JWT signatures against its JWKS endpoint, and `python-dotenv` to load the specified local `.env` settings. These are backend runtime requirements; no browser dependencies are needed.

### Sign-in, app shell, and API assembly (single integration owner across all phases)

- `backend/app/main.py` — assemble the auth, search, and existing API routes; serve the built frontend and run migrations at startup.
- `frontend/src/App.tsx` — session gating, sign-in state, shared header composition, and attribution in record/activity surfaces.
- `frontend/src/api.ts` — attach the current session token to API requests and handle expired or rejected sessions.
- `frontend/src/auth.ts` — new browser sign-in, session, and sign-out operations using fetch to the Supabase Auth API.
- `frontend/src/AuthForm.tsx` and `frontend/src/AuthForm.css` — new email-and-password sign-in screen.
- `frontend/src/Header.tsx` — new shared header; compose search and user-menu components here as their phases complete.
- `frontend/src/test/App.test.tsx`, `frontend/src/test/api.test.ts` — app gating, session handling, and authenticated API behavior.
- `render.yaml` — new single-service Render configuration, with Supabase settings supplied in Render rather than committed.

### Search

- `backend/app/search.py` — new search query for organizations, contacts, and deals, case-insensitive on Postgres and SQLite.
- `backend/tests/test_search.py` — new search behavior tests on SQLite.
- `frontend/src/SearchBox.tsx`, `frontend/src/SearchBox.css`, `frontend/src/searchApi.ts` — new grouped, incremental search dropdown and its API client.
- `frontend/src/test/search.test.tsx` — new search rendering, grouping, and navigation tests.

### User menu and theme

- `frontend/src/UserMenu.tsx`, `frontend/src/UserMenu.css` — new initials menu, theme choices, and sign-out action.
- `frontend/src/theme.ts` — persist Light, Dark, or System and follow the device preference for System.
- `frontend/src/test/UserMenu.test.tsx`, `frontend/src/test/theme.test.ts` — menu and theme preference tests.

### End-to-end coverage

- `e2e/accountable.spec.ts` — sign in before existing CRM walkthroughs.
- `e2e/auth.spec.ts`, `e2e/search.spec.ts`, `e2e/user-menu.spec.ts` — new end-to-end scenarios for auth gating, search, and the menu.
- `playwright.config.ts` — local app setup only if needed to run the built app or a deterministic fake auth service; tests must not contact Supabase.

## Order of work

### Phase 1: sign-in and database

1. Add environment configuration, Postgres support, versioned migrations, and attribution fields while keeping isolated SQLite test databases. Seed the initial Supabase database with the existing sample data; do not migrate data from the former local SQLite file.
2. Add Supabase email-and-password sign-in. Verify the token on every API request and derive the actor from its verified email claim; never accept an actor identity from request data. Require sign-in on every page and API route. Do not add sign-up, password reset, Google login, roles, or permissions.
3. Add the sign-in screen and session-aware API client. Create the shared header shell with a stable place for the later search and menu components. Keep the browser limited to the publishable key.
4. Add the Render free-plan service configuration so FastAPI serves the built frontend and API and runs migrations at startup. Configure secrets only in Render or local `.env`.
5. Make unit and end-to-end test authentication deterministic with fake identities. Confirm tests do not connect to Supabase and CI needs no Supabase secrets.
6. Enable row-level security on every application table in the exposed `public` schema, including `schema_migrations`, and cover the migration in backend tests.

### Phase 2: search

1. Add a search API for partial-name matches across Organizations, Contacts, and Deals. Use `ILIKE` on Postgres and `LOWER`/`LIKE` on SQLite so behavior matches.
2. Build the top-bar search dropdown with grouped results, case-insensitive incremental matching, and links to each matching detail page.
3. Integrate the search component into the shared header through the integration owner, without changing the sign-in/database contract.

### Phase 3: user menu

1. Move the existing theme control into a menu under the signed-in user's initials. Add Light, Dark, System, and sign-out actions.
2. Persist the selected theme mode. System follows the device preference initially and after reload; Light remains the default.
3. Integrate the menu into the shared header through the integration owner. Check all menu and sign-in surfaces in both themes and at laptop, tablet, and phone widths.

## Risks

- Invalid, expired, or incorrectly verified tokens could expose every API route. Keep verification on every request and derive identity only from the verified token.
- Production Postgres and test SQLite differ in SQL behavior. Keep database-specific search behavior explicit and test the same outcomes on SQLite; verify the deployed Postgres path separately.
- Existing local SQLite data is not migrated. Supabase starts with sample data, so communicate this clearly in setup and deployment instructions.
- Migrations must complete before seeding or serving requests, and repeated startup must not duplicate sample data or lose records.
- Tests or browser checks could accidentally use production Supabase credentials. Use isolated SQLite and deterministic fake auth; keep secrets out of `render.yaml` and CI.
- A missing or malformed auth email claim could break attribution. Reject the request rather than trusting a client-supplied identity.
- Search results and the user menu must remain usable in a responsive header without page-level horizontal overflow or contrast regressions.
- Keep dependencies unchanged unless Postgres connectivity requires a driver; any new dependency needs a clear justification.

## Proof

### Unit tests

- Backend pytest: `backend/tests/test_auth.py`, `backend/tests/test_api.py`, and `backend/tests/test_search.py`, plus the existing backend suite through `npm run test:backend`.
- Frontend Vitest: `frontend/src/test/App.test.tsx`, `frontend/src/test/api.test.ts`, `frontend/src/test/search.test.tsx`, `frontend/src/test/UserMenu.test.tsx`, and `frontend/src/test/theme.test.ts`, plus the existing frontend suite through `npm run test:frontend`.
- Unit coverage must pass through `npm run test:unit` without connecting to Supabase, with or without `.env` settings. Keep all unit tests under one second on the development computer.

### End-to-end tests

- `e2e/accountable.spec.ts` — signed-in CRM workflows remain available.
- `e2e/auth.spec.ts` — every page presents sign-in when signed out, API routes reject unauthenticated requests, and a test user can sign in and sign out.
- `e2e/search.spec.ts` — partial, case-insensitive matches from all three record types are grouped and navigate to their detail pages.
- `e2e/user-menu.spec.ts` — initials menu actions, persisted Light/Dark/System selection, device-following System behavior, and sign-out.
- Run `npm run test:e2e` against the local app and deterministic fake auth only. Finish with `npm run check` and `npm test`; neither command may contact Supabase.
