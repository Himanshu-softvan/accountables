# Independent review: multi-user branch against `main`

## Important findings

### Startup seeding can erase existing records

[`backend/app/main.py:21`](backend/app/main.py#L21) calls `reset_database()` whenever the organizations table is empty. [`backend/app/seed.py:13`](backend/app/seed.py#L13) deletes every activity, deal, contact, organization, and stage-change row before reseeding. If a user deletes the last organization while unlinked contacts or deals remain, the next service restart will erase those records and replace the database with sample data. Seed only a genuinely new database or use a persistent seed marker; do not infer that the whole database is empty from the organization count alone.

### The SPA fallback can serve files outside the frontend directory

[`backend/app/main.py:717`](backend/app/main.py#L717) joins the untrusted catch-all route path directly to `frontend_dist`, and line 718 serves it whenever the resulting path is a file. A traversal path can escape the distribution directory and expose sibling files, including `.env` when present. Resolve the candidate and serve it only when it remains inside `frontend_dist`; otherwise return the SPA index.

### Record and pipeline screens hide API failures

[`frontend/src/App.tsx:551`](frontend/src/App.tsx#L551), [`frontend/src/App.tsx:927`](frontend/src/App.tsx#L927), and [`frontend/src/App.tsx:1179`](frontend/src/App.tsx#L1179) start record-table, detail, and pipeline requests without handling rejections. The API client throws on non-success responses, including the 503 authentication-verification failures this branch can return. The pipeline then stays on `Loading pipeline...`, detail pages stay on `Loading record...`, and record tables can appear empty. Surface an error and a retry action on these screens, as the Dashboard already does.
