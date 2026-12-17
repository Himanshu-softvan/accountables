# Accountable MVP Specification

This document turns `docs/intent.md` into buildable requirements and a design.
If this document disagrees with the intent, `docs/intent.md` wins.

## Concerns

These points need an explicit decision before implementation.

1. **Cascade behavior on delete is the main unresolved edge case.** The intent requires linked records to be handled and says deleting an organization/contact/deal may delete linked records. Recommendation: organization deletion deletes its contacts, deals, and all activities/stage changes reached through those deals; contact deletion keeps deals but removes the contact link and deletes activities logged against the contact; deal deletion deletes its activities and stage changes. The confirmation will show exact counts before deletion.
2. **"At every stage" and "at every status" are minimum sample-data targets.** Recommendation: include 6 organizations, 30 contacts (10 each at Lead, Qualified, and Customer), 72 deals (12 in each stage), and 20 activities. This makes all states visible without overwhelming a local MVP.
3. **A custom hand-set probability is not known after a page reload unless it is stored.** Recommendation: every deal stores the probability and stage separately. A move to a different stage always sets the stage's usual probability before the move is saved, so the stored probability is authoritative.
4. **Fonts must work with no internet connection.** Recommendation: install the three brand fonts from Fontsource npm packages and serve them locally. No runtime Google Fonts request is allowed.
5. **Small white text on brand alert colors may fail contrast.** Recommendation: use darkened Cerulean and Raspberry shades for white-text controls and leave the documented brand values for backgrounds and large accents.

---

## 1. Product requirements

### 1.1 Users and environment

- One salesperson runs the app on their own laptop or desktop.
- The MVP has five screens: Dashboard, Organizations, Contacts, Deals, and Pipeline.
- Light mode only. Target 1440x900 and support down to 1280x800.
- No sign-in, accounts, shared users, external integrations, mobile layout, dark mode, custom fields, imports, exports, or currencies beyond USD.
- The app runs locally with no internet connection after setup.
- `npm run dev` starts the backend and frontend together.
- `npm run seed` resets SQLite to sample data.
- Changes persist in SQLite across refreshes and restarts.

### 1.2 Navigation

- A persistent left navigation lists Dashboard, Organizations, Contacts, Deals, and Pipeline.
- The Dashboard is the landing route.
- Record names use navigation links to detail pages.
- Actions use short, plain-English labels.

## 2. Record model

### Organization

| Field | Type | Rules |
|---|---|---|
| Name | Text | Required |
| Website | Text | Optional; display as a link and add `https://` if missing |
| Industry | Text | Optional |
| Notes | Long text | Optional |

### Contact

| Field | Type | Rules |
|---|---|---|
| Name | Text | Required |
| Email | Text | Optional; validate as an email address |
| Phone | Text | Optional |
| Job title | Text | Optional |
| Organization | Organization | Optional |
| Status | Lead, Qualified, Customer | Required; default Lead |

### Deal

| Field | Type | Rules |
|---|---|---|
| Name | Text | Required |
| Organization | Organization | Optional only after a deleted organization, otherwise required |
| Main contact | Contact | Optional |
| Stage | New, Qualified, Proposal, Negotiation, Won, Lost | Required |
| Value | Whole USD | Required; zero or greater |
| Probability | Whole percent | 0-100; stage default applies on stage changes |
| Close date | Date | Optional; expected while open, actual when Won or Lost |
| Pipeline position | Integer | Internal only |

Usual probabilities:

| Stage | Probability |
|---|---:|
| New | 10% |
| Qualified | 25% |
| Proposal | 50% |
| Negotiation | 75% |
| Won | 100% |
| Lost | 0% |

Every record stores created and updated timestamps.

### Activity

| Field | Type | Rules |
|---|---|---|
| Type | Note, Call, Email | Required; default Note |
| Description | Long text | Required |
| Related record | Contact or Deal | Set by the page where it is logged |
| Happened at | Date and time | Required; default current time |
| Follow-up date | Date | Optional |
| Done | Boolean | Only meaningful with a follow-up date |

## 3. Business rules

### Stage changes

- Stage changes can happen from the Pipeline card, the Deal detail page, or the edit form.
- A stage change sets probability to the usual probability for the new stage.
- The app creates a timeline entry: `Moved from {old} to {new}`.
- Moving to Won or Lost sets close date to today.
- Moving to Won sets the main contact's status to Customer.
- Creating a deal does not create a stage-change entry.
- Creating a deal at Won or Lost sets close date to today and updates its main contact to Customer.
- Moving within the same stage changes only pipeline position.
- Hand-set probability is retained until the deal changes stage.
- In the edit form, stage changes offer the new stage's default probability, which the user may override before saving.

### Late deals

- A deal is late if it is open, New through Negotiation, and close date is before today.
- Late deals show "Late" and their number of late days in tables, cards, and detail pages.

### Timelines

- Deal timelines contain activities and stage changes, newest first.
- Contact timelines contain their activities and each activity/stage change for deals where they are the main contact.
- Organization detail pages list, but do not merge into, organization activities.

### Follow-ups

- A follow-up is open while it has a follow-up date and is not done.
- Follow-ups before today are overdue.
- Follow-ups due today are upcoming and display `Today`.
- Open follow-ups can be marked done or reopened from their timeline or Dashboard.

### Deletes

Delete actions require confirmation and state the exact number of affected linked records.

| Delete | Records retained | Records deleted |
|---|---|---|
| Organization | No organization remains | Organization, its contacts, deals, deal activities, and deal stage changes |
| Contact | Deals remain with main contact cleared | Contact and activities logged against it |
| Deal | Organization and contact remain | Deal, activities logged against it, and stage changes |
| Activity | All parent records remain | Activity |

These are permanent actions with no undo in the MVP.

## 4. Screen requirements

### 4.1 Dashboard

Display:

- a period picker: Quarter to date, Year to date, Last quarter, and Last year
- revenue won for the selected period
- deals won for the selected period
- win rate for the selected period
- open pipeline value and deal count
- expected open revenue
- a line chart of running revenue won
- a bar chart of deals won per week or month
- a visual funnel for open stages
- recent activity
- upcoming and overdue follow-ups

Date rules:

- Quarter to date starts on the first day of the current quarter and ends today.
- Year to date starts on January 1 and ends today.
- Last quarter starts on the first day of the previous quarter and ends on its last day.
- Last year starts on January 1 and ends on December 31 of the previous year.
- Revenue won includes Won deals with close dates in the selected period.
- Win rate is won deals divided by Won and Lost deals with close dates in the selected period; show `-` if the denominator is zero.
- Open pipeline always includes New through Negotiation at the current time.
- Expected revenue is the sum of value times probability, rounded once at the end.
- Funnel sections show stage name, deal count, value, and expected revenue for New through Negotiation.
- Recent activity shows the latest 10 activities and stage changes.
- Follow-ups show overdue items first, then items through the selected follow-up period.

### 4.2 Organizations, Contacts, and Deals tables

Every table provides:

- incremental case-insensitive search across displayed text columns
- clickable sortable headings with an ascending/descending indicator
- add, edit, and delete actions
- row counts and filtered counts
- no pagination; the header remains visible while the body scrolls
- record navigation by clicking outside the edit/delete controls

Organizations columns:

- Name
- Industry
- Website
- Contact count
- Open deal count
- Open deal value

Contacts columns:

- Name
- Status
- Organization
- Job title
- Email
- Phone

Contacts include All, Lead, Qualified, and Customer filters with counts.

Deals columns:

- Name
- Organization
- Main contact
- Stage
- Value
- Probability
- Expected revenue
- Close date

Default sorting:

- Organizations: Name ascending
- Contacts: Name ascending
- Deals: Close date ascending, with undated deals last

### 4.3 Organization, Contact, and Deal detail pages

- Show editable record details.
- Organizations show linked contacts and deals.
- Contacts show organization, details, and newest-first timeline.
- Deals show organization, main contact, stage, value, probability, close date, and newest-first timeline.
- Activities can be added and edited from contact and deal timelines.
- A follow-up can be marked done or reopened from a timeline.
- A stage change cannot be edited or deleted.

### 4.4 Pipeline

- One column for each fixed stage: New, Qualified, Proposal, Negotiation, Won, Lost.
- Cards show name, organization, value, probability, and close date when present.
- Open cards show `Late` and late days when overdue.
- Cards can move to another stage or be reordered within a stage.
- A card dropped anywhere in a column remains at that position after refresh.
- The header shows count and total value for open deals in that column.
- Open columns show expected revenue in the header.
- Board totals count open deals and open value/expected revenue only.
- A Won or Lost card is shown as a result of that stage and uses the closed-deal close date.
- The board supports adding a deal directly into a selected column.

## 5. Chosen mockup

**Chosen: Concept 2 - Forecast.**

- The horizontal navigation keeps the five main areas visible and gives the Dashboard a clear, calm landing layout.
- The top KPI hierarchy separates the won-sales summary from open-pipeline information.
- The line chart, deal-won bar chart, open funnel, follow-ups, and recent activity are easy to scan in distinct panels.
- The Pipeline remains the focal board below the sales summary and uses the full width effectively.
- The restrained white panels, rounded surfaces, and dark-midnight lead section match the Accountable brand.
- The six-stage board remains compact while clearly showing stage totals and late deals.

The chosen implementation reference is [concept-2.html](mockups/concept-2.html), with the 1440x900 visual reference in [concept-2.png](mockups/concept-2.png).

## 6. Brand and visual design

### Fonts

- Instrument Sans for headings and body.
- Instrument Serif for accents and pull quotes.
- JetBrains Mono for numbers and identifiers.
- Serve Fontsource packages locally; do not fetch Google Fonts at runtime.

### Color and surfaces

- Page background: `#F0F4F5`
- White panels and cards
- Ink: `#073B4C`
- Primary: Sea Green `#06D6A0`
- Secondary: Marigold `#FFC145`
- Tertiary: Coral `#F78C6B`
- Information: Cerulean `#118AB2`
- Highlight: Raspberry `#EF476F`

Use Sea Green, Marigold, and Coral for series or stages where three items sit together. Add Cerulean fourth and Raspberry fifth. Use darkened brand shades for small text or controls when contrast requires it.

Panels have rounded corners and no outline. Avoid full-width edge borders and excessive gradients.

### Tone

Use plain, concise business English. Show USD values with a dollar sign and whole-dollar formatting. Do not use marketing slogans or exclamation marks.

### Dashboard composition

- A compact header with period controls.
- KPI cards with no heavy decoration.
- Line and bar charts in separate rounded panels.
- A visually distinct funnel using stage colors in order.
- Recent activity and follow-ups as dense, readable lists.

## 7. Architecture

### Frontend

- React and TypeScript with Vite.
- A mature data-table library for sorting, search, counts, and responsive table structure.
- A mature chart library for the line chart and bar chart.
- A mature drag-and-drop library for pipeline cards and within-column positions.
- Frontend unit tests use Vitest.

### Backend

- Python 3.12, FastAPI, uv, and SQLAlchemy Core.
- SQLite database file inside the project next to the backend.
- SQLAlchemy Core is used for database operations; raw SQL is not used.
- The backend provides JSON endpoints for organizations, contacts, deals, activities, stage changes, dashboard aggregates, and follow-ups.
- A foreign key cascade or application-level cascade must match the delete rules in section 3.

### Data initialization

- A new database is seeded automatically.
- `npm run seed` recreates sample data deterministically enough that dates remain anchored to today and no old data remains.
- Tests use an isolated database and never alter the user's database.

### API behavior

- Invalid payloads return client errors with field-level validation messages.
- Missing records return `404`.
- Delete confirmation and delete operations report affected record counts.
- Every successful mutation returns or invalidates the relevant frontend data so tables, detail pages, Dashboard figures, and Pipeline totals stay in sync.

## 8. Sample data

- 6 organizations across several industries
- 30 contacts: 10 Lead, 10 Qualified, 10 Customer
- 72 deals: 12 at each stage
- 20 activities
- open deals include a few late close dates
- several open deals include hand-set probabilities
- Won deals include wins across recent and earlier months
- Lost deals are present across recent and earlier months
- follow-ups include overdue, today, upcoming, and completed examples
- every organization has at least one contact or deal
- won deals have Customer main contacts

## 9. Acceptance criteria

1. A non-technical user can complete setup once, run `npm run dev`, and open the local Dashboard with sample data.
2. Search, sorting, add, edit, and delete work in Organizations, Contacts, and Deals and persist across refresh and restart.
3. Contact status filters work with search and with counts.
4. Record detail pages show linked records and newest-first timelines.
5. Pipeline dragging changes stage and pipeline position, updates totals immediately, and persists position.
6. Hand-set probabilities persist until the stage changes.
7. Moving a deal to Won or Lost sets close date today and its stage timeline entry appears across the relevant screens.
8. Activities and follow-ups persist, appear in the correct timeline, and can be completed/reopened.
9. Dashboard figures match SQLite data and update after won deals or follow-up changes.
10. `npm run seed` resets the database to sample data.
11. All screens follow the brand and remain usable from 1280x800 through 1440x900.
12. A real-browser walkthrough of every section has no console errors.
13. Unit and end-to-end tests pass through `npm test`.

## 10. Verification design

### Backend tests

- Record CRUD and cascade deletion.
- Validation, stage probability, close date, and Won contact updates.
- Pipeline position ordering.
- Timeline ordering.
- Follow-up overdue/upcoming calculation.
- Dashboard period and chart calculations.

### Frontend tests

- Search and sorting.
- Status filters.
- Forms and validation.
- Pipeline card ordering and optimistic or confirmed totals.
- Dashboard period controls and follow-up completion.

### Playwright tests

- Start app and database on an isolated test environment.
- Exercise Dashboard, Organizations, Contacts, Deals, and Pipeline.
- Add, search, edit, delete, and reset sample data.
- Drag cards within and between columns.
- Log activities and follow-ups.
- Reload and restart the app, verifying persisted changes.
- Check desktop layouts and browser console for errors.

