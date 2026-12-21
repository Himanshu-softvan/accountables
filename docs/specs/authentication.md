## Authentication and access

Accountable uses Supabase Auth with email and password sign-in. There is no sign-up page; accounts are added in the Supabase dashboard.

Every page requires a signed-in user. When signed out, the application shows the sign-in screen. Every API route rejects unauthenticated requests.

The browser holds only the Supabase publishable key. The backend verifies the authentication token on every request and derives the user identity from the verified token's email. Asymmetric tokens are checked against Supabase's JWKS; legacy HS256 tokens are checked by Supabase's Auth user endpoint unless the server-only `SUPABASE_JWT_SECRET` is configured, in which case HS256 tokens are verified locally. Keep that secret only in the backend environment (`.env` locally or the hosting provider's secret settings); never expose it to the browser. The backend never accepts the acting user from request data. Everyone who can sign in has the same access; roles and permissions are not included.

There is no Google sign-in, magic-link sign-in, or password-reset flow.

Startup migrations enable row-level security on all application tables in `public`, including the migration history table. The browser accesses data only through the authenticated FastAPI API.
