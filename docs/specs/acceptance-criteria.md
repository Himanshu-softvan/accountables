## Acceptance criteria

1. A user can run `npm run dev`, open the Dashboard, and see complete sample data.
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
15. The theme toggle is available beside the avatar on every page, changes the full application immediately, and remains selected after reload.
16. Dark mode screenshots of the Dashboard and Pipeline and light-mode screenshots of the same pages are saved at 1440x900 for visual verification.
