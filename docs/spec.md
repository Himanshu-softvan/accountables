# Accountable Product Specification

Accountable is a local, private sales CRM for one salesperson. It brings organizations, contacts, deals, activities, and follow-ups into one desktop application. The product starts with a complete sales CRM and grows toward a broader business operating system, but the current product scope is the MVP described in this document.

A small business may currently track customers and sales across spreadsheets, inboxes, and personal memory. Accountable gives that user one place to see companies, people, pipeline, recent activity, expected revenue, and upcoming work. It is designed to be sharp, modern, professional, and pleasant to use.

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

## Records

Every record stores its created and updated timestamps.

### Organization

| Field    | Type      | Rules                                                       |
| -------- | --------- | ----------------------------------------------------------- |
| Name     | Text      | Required                                                    |
| Website  | Text      | Optional; display as a link and add `https://` when missing |
| Industry | Text      | Optional                                                    |
| Notes    | Long text | Optional                                                    |

An organization can have many contacts and many deals.

### Contact

| Field        | Type                      | Rules                                   |
| ------------ | ------------------------- | --------------------------------------- |
| Name         | Text                      | Required                                |
| Email        | Text                      | Optional; must be an email-shaped value |
| Phone        | Text                      | Optional                                |
| Job title    | Text                      | Optional                                |
| Organization | Organization              | Optional                                |
| Status       | Lead, Qualified, Customer | Required; default Lead                  |

A lead is a Contact whose status is Lead. There is no separate lead record type or lead table.

### Deal

| Field             | Type                                             | Rules                                                                                                   |
| ----------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| Name              | Text                                             | Required                                                                                                |
| Organization      | Organization                                     | Required except while an organization is in the process of being deleted or edited with no organization |
| Main contact      | Contact                                          | Optional                                                                                                |
| Stage             | New, Qualified, Proposal, Negotiation, Won, Lost | Required; default New                                                                                   |
| Value             | Whole US dollars                                 | Required; zero or more                                                                                  |
| Probability       | Whole percent                                    | 0 through 100                                                                                           |
| Close date        | Date                                             | Optional while open; moving to Won or Lost sets the date to today                                       |
| Pipeline position | Integer                                          | Internal ordering value; never part of normal editing                                                   |

Usual stage probabilities:

| Stage       | Probability |
| ----------- | ----------: |
| New         |         10% |
| Qualified   |         25% |
| Proposal    |         50% |
| Negotiation |         75% |
| Won         |        100% |
| Lost        |          0% |

A stage change sets probability to the new stage's usual probability. A user-set probability is retained until the next stage change. Reopening a Won or Lost deal retains its close date and can be edited later.

### Activity

| Field          | Type                    | Rules                                             |
| -------------- | ----------------------- | ------------------------------------------------- |
| Type           | Note, Call, Email       | Required; default Note                            |
| Description    | Long text               | Required                                          |
| Related to     | One contact or one deal | Set by the page or record where it is logged      |
| Happened at    | Date and time           | Required; default to the current time             |
| Follow-up date | Date                    | Optional                                          |
| Done           | Boolean                 | Only applies to an activity with a follow-up date |

## Business rules

### Stage changes

Any stage change made on the Pipeline, a Deal page, or the edit form must:

1. Set the Deal's stage.
2. Set probability to the usual probability of the new stage unless the edit form explicitly overrides it.
3. Create a stage-change timeline entry labeled `Moved from {old stage} to {new stage}`.
4. Set close date to today for Won or Lost.
5. Set the main contact to Customer when moving to Won.

Creating a Deal does not create a stage-change entry. Moving a card within the same stage changes only pipeline position.

### Late deals

A Deal is late when it is open, New through Negotiation, and its close date is before today. It shows `Late` and the number of late days in the table, on its Pipeline card, and on its detail page.

### Timelines

Timelines are newest first.

- A Deal timeline combines its activities and stage changes.
- A Contact timeline combines activities logged directly against the contact and activities and stage changes for Deals where the contact is the main contact.
- Timeline entries for activities and stage changes are labeled with the related Deal when relevant.
- Organization detail pages show linked Contacts and Deals but do not merge them into a single timeline.
- Stage-change entries cannot be edited or deleted.
- Activities can be created, edited, deleted, completed, and reopened.

### Follow-ups

An activity is an open follow-up while it has a follow-up date and is not done.

- Before today: overdue.
- Today: upcoming, displayed as `Today`.
- After today: upcoming.
- Open follow-ups appear on the Dashboard and in timelines.
- Completing a follow-up removes it from the open follow-up lists until reopened.

### Deletion

Delete actions ask for confirmation and explain or count the records that will be affected. Deletes are permanent.

| Deleting     | Records retained                      | Records deleted or changed                                                                    |
| ------------ | ------------------------------------- | --------------------------------------------------------------------------------------------- |
| Organization | None.                                 | The Organization is deleted. Linked Contacts and Deals remain and are unlinked.               |
| Contact      | Linked Deals remain.                  | The Contact is deleted, its activities are deleted, and linked Deals lose their main contact. |
| Deal         | Organization and main contact remain. | The Deal, its activities, and its stage changes are deleted.                                  |
| Activity     | Parent record remains.                | Only the Activity is deleted.                                                                 |

Organization deletion therefore does not delete contacts or deals.

## Screens

### Dashboard

The Dashboard is the landing page and provides:

- Quarter to date by default
- Year to date
- Last quarter
- Last year
- Revenue won
- Deals won
- Win rate
- Open pipeline value and deal count
- Expected open revenue
- A revenue-won line chart
- A deals-won bar chart
- An open-stage funnel
- The 10 most recent activities and stage changes
- Overdue and upcoming follow-ups

Revenue and win figures use close date and the selected period:

- Revenue won is the total value of Won Deals with close dates in the period.
- Deals won is the count of those Deals.
- Win rate is Won Deals divided by Won plus Lost Deals with close dates in the period.
- Open pipeline always covers open Deals, New through Negotiation.
- Expected revenue is the sum of value times probability, rounded once at the end.
- The funnel shows value, deal count, and expected revenue for every open stage.
- Recent activity includes activities and stage changes, newest first.

The chosen visual reference is Concept 2 - Forecast:

- [HTML mockup](mockups/concept-2.html)
- [1440x900 screenshot](mockups/concept-2.png)

### Organizations

The Organizations table provides:

- Search across displayed text
- Sortable headings
- Add, edit, and delete actions
- Count of Contacts and open Deals
- Open Deal value
- Navigation to the Organization detail page

The organization detail page shows organization fields, linked Contacts, and linked Deals.

### Contacts

The Contacts table provides:

- Search across displayed text
- Sortable headings
- Status filters for All, Lead, Qualified, and Customer
- Filter and search counts
- Add, edit, and delete actions
- Navigation to the Contact detail page

The contact detail page shows organization and contact fields plus the newest-first timeline.

### Deals

The Deals table provides:

- Search across displayed text
- Sortable headings
- Add, edit, and delete actions
- Organization, main contact, stage, value, probability, expected revenue, and close date
- Late indicators for open past-due Deals
- Navigation to the Deal detail page

Default sorting is close date ascending, with undated Deals last.

The deal detail page shows all Deal fields and the newest-first timeline.

### Pipeline

The Pipeline contains one column for each stage:

- New
- Qualified
- Proposal
- Negotiation
- Won
- Lost

Cards show the Deal name, organization, value, probability, close date, and late status when applicable.

- Cards can move between stages and be reordered within a stage.
- A cross-stage move changes stage and usual probability.
- A within-stage move changes only position.
- Dropped cards retain their exact position after refresh.
- Each open column shows open value and expected revenue.
- The board shows open Deal count, open value, and expected open revenue.
- Won and Lost show closing-stage cards and values for this quarter.
- A deal can be created directly in a selected stage.

## Table behavior

Every table:

- Filters incrementally and ignores case.
- Matches text in its displayed columns.
- Sorts ascending or descending from column headings.
- Shows filtered and total row counts.
- Has a record-create action.
- Offers Edit and Delete controls on every row.
- Opens the record detail page when the row outside controls is selected.
- Keeps its header visible while scrolling.
- Does not paginate.

Organizations default to name ascending. Contacts default to name ascending. Deals default to close date ascending, with undated Deals last.

## Look and brand

The product supports light and dark modes. Light mode is the default and remains visually unchanged apart from the theme toggle.

### Fonts

- Instrument Sans: headings and body
- Instrument Serif: accents and quotations
- JetBrains Mono: numbers and identifiers

Fonts are bundled and served locally through Fontsource packages.

### Colors

- Theme colors are defined centrally as design tokens. Components and charts must consume tokens rather than scattered local overrides.
- Light page background: `#F0F4F5`
- Dark page background: `#04232E`
- Light panels and cards: white
- Dark panels and cards: black
- Light-mode ink: `#073B4C`
- Dark-mode ink: Sea Mist `#CDD8DB`
- Sea Green: `#06D6A0`
- Marigold: `#FFC145`
- Coral: `#F78C6B`
- Cerulean: `#118AB2`
- Raspberry: `#EF476F`

Sea Green, Marigold, and Coral are used for adjacent series or stages. Cerulean and Raspberry follow when more colors are needed. Small text and controls use contrast-safe brand shades.

Panels are rounded with no outline. Do not use edge borders or excessive gradients.

Dark mode must use contrast-safe text and control colors across the navigation, tables, forms, dialogs, messages, charts, cards, and all other surfaces. The theme switch may not introduce any mode-specific text contrast below the existing light-mode standard.

Use plain business English, short labels, and whole-dollar USD formatting.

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

## Sample data

Accountable ships with:

- 6 organizations across several industries
- 30 contacts, with 10 Lead, 10 Qualified, and 10 Customer
- 72 deals, with 12 in each stage
- 20 activities
- A few open deals that are late
- Several deals with hand-set probabilities
- Won and Lost deals across recent and earlier months
- Overdue, today, upcoming, and completed follow-ups

Every won deal has a Customer main contact.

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
