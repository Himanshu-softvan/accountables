## Product scope

### Users and environment

- A small team uses one shared Accountable web application.
- The application is available over the internet and requires an internet connection during normal use.
- It has a responsive light-mode and dark-mode interface for laptop, tablet and phone widths. It is designed for 1440x900 and supports 1280x800 and smaller contained layouts.
- Production data is stored in Postgres on Supabase. Automated tests use isolated SQLite databases and run without connecting to Supabase.
- The app is deployed to Render's free plan as one web service. FastAPI serves the built frontend and API, runs migrations at startup, and is available at its `onrender.com` address.
- Runtime settings are `DATABASE_URL`, `SUPABASE_URL`, and `SUPABASE_PUBLISHABLE_KEY`, configured in `.env` for local use and in Render for deployment. `SUPABASE_JWT_SECRET` is an optional backend-only setting for locally verifying legacy HS256 tokens.
- No roles or permissions, migration of data from the former local SQLite database, Google sign-in, magic links, password reset, integrations, AI features, custom fields, tags, imports, exports, or currencies other than USD are included.

### Navigation

The application has five sections:

- Dashboard
- Organizations
- Contacts
- Deals
- Pipeline

Dashboard is the landing route. Horizontal navigation remains visible at desktop widths. Record names link to their detail pages. A search box in the top bar finds organizations, contacts, and deals by partial name without case sensitivity. As the user types, results appear in a dropdown grouped by record type and link to the matching detail pages.

The signed-in user's initials open a menu in the header on every page. The menu provides theme choices (Light, Dark, or System) and sign-out. Light is the default. The selected choice is remembered; System follows the device's theme preference and remains selected after reload so it continues to follow that preference.
