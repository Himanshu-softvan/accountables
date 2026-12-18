## Product scope

### Users and environment

- One salesperson uses Accountable on their own computer.
- The app runs locally on Mac, Linux, or Windows.
- It has a responsive light-mode and dark-mode interface for laptop, tablet and phone widths. It is designed for 1440x900 and supports 1280x800 and smaller contained layouts.
- The runtime is offline and stores data in a SQLite database file inside the project next to the backend.
- Setup is documented in `docs/STATUS.md`.
- No sign-in, multiple users, remote access, device theme following, integrations, AI features, custom fields, tags, imports, exports, or currencies other than USD are included.

### Navigation

The application has five sections:

- Dashboard
- Organizations
- Contacts
- Deals
- Pipeline

Dashboard is the landing route. Horizontal navigation remains visible at desktop widths. Record names link to their detail pages.

A theme toggle appears beside the avatar in the header on every page. Light is the default. Selecting Dark or Light updates the full application and persists the choice locally, so it remains selected after a reload or restart.
