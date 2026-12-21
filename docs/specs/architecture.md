## Architecture

### Frontend

- React
- TypeScript
- Vite
- Vitest
- Theme tokens in a single shared location
- Local persisted theme preference
- Mature libraries for tables, charts, and drag-and-drop behavior
- Local Fontsource assets

### Backend

- Python 3.12
- FastAPI
- uv
- SQLAlchemy Core
- Postgres for the shared application database; SQLite for isolated tests
- Supabase Auth for email-and-password sign-in
- JSON API
- pytest

The backend verifies the Supabase token on every API request and derives the acting user from its verified email claim. Asymmetric tokens use Supabase's JWKS; legacy HS256 tokens are checked through Supabase Auth's user endpoint. Runtime settings are `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_PUBLISHABLE_KEY`. The browser receives only the publishable key.

Case-insensitive search behaves the same on SQLite and Postgres: the backend uses `ILIKE` on Postgres and `LOWER`/`LIKE` on SQLite.

The application deploys to Render as one web service. FastAPI serves the built frontend and API, migrations run at startup, and the service is available at its `onrender.com` address. Supabase settings are configured in Render and are not written into `render.yaml`.

### Commands

- `npm run dev` starts the frontend and backend together.
- `npm run seed` resets the local database to sample data.
- `npm test` runs backend, frontend, and browser tests.

The test database is separate from the shared application database. Tests must not change user data or connect to Supabase, with or without runtime settings in `.env`; CI needs no Supabase secrets. End-to-end tests and UI checks sign in using test credentials and do not use anyone's real password. Unit tests, old and new, run in under one second on the development computer.
