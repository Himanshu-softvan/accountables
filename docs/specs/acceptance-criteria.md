## Acceptance criteria

1. The deployed web application is available to a small team over the internet, and a signed-in user can open the Dashboard and see the shared data.
2. Organizations, Contacts, and Deals support search, sorting, add, edit, delete, and persistence across refresh and restart.
3. Delete confirmation is shown before permanent deletion and describes or counts affected records.
4. Contact status filters work together with search.
5. Organization, Contact, and Deal detail pages show linked records and relevant timelines.
6. Activities and follow-ups can be created, edited, deleted, completed, and reopened.
7. Pipeline drag-and-drop changes stage or position and persists exact card order and totals.
8. Moving a Deal to Won or Lost sets probability and close date correctly and records the stage-change timeline entry.
9. Reopening a closed Deal keeps its close date.
10. Dashboard period figures, charts, funnel, recent activity, and follow-ups match database data.
11. `npm run seed` restores sample data.
12. Every screen follows the brand at 1440x900 and 1280x800.
13. A real-browser walkthrough completes all main actions with no console errors.
14. Backend, frontend, and end-to-end tests pass through `npm run check`.
15. Every page requires sign-in; signed-out users see the sign-in screen and every API route rejects unauthenticated requests.
16. Each Organization, Contact, Deal, and Activity records who created and last changed it, and record and activity surfaces show who added it.
17. Top-bar search finds Organizations, Contacts, and Deals by partial name without case sensitivity, groups results by type, and links to detail pages.
18. The initials menu offers Light, Dark, System, and sign-out; its remembered System choice follows the device preference after reload.
19. The deployed app runs on Render's free plan as one web service with FastAPI serving the built frontend and API and migrations running at startup.
20. Tests run without connecting to Supabase, use isolated SQLite databases, and pass through `npm run check`.
21. The built app runs locally as it does on Render, signed in against Supabase.
22. Dark mode screenshots of the Dashboard and Pipeline and light-mode screenshots of the same pages are saved at 1440x900 for visual verification.
