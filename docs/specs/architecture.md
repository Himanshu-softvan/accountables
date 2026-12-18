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
- SQLite
- JSON API
- pytest

The database file is local to the backend and is not part of source control.

### Commands

- `npm run dev` starts the frontend and backend together.
- `npm run seed` resets the local database to sample data.
- `npm test` runs backend, frontend, and browser tests.

The test database is separate from the user database. Tests must not change user data.
