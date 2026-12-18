## Authentication and access

Accountable uses Supabase Auth with email and password sign-in. There is no sign-up page; accounts are added in the Supabase dashboard.

Every page requires a signed-in user. When signed out, the application shows the sign-in screen. Every API route rejects unauthenticated requests.

The browser holds only the Supabase publishable key. The backend verifies the authentication token on every request and derives the user identity from the verified token's email. It never accepts the acting user from request data. Everyone who can sign in has the same access; roles and permissions are not included.

There is no Google sign-in, magic-link sign-in, or password-reset flow.
