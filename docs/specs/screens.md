## Screens

### Shared header

Signed-in pages share navigation, a partial and case-insensitive search box grouped by Organizations, Contacts, and Deals, and an initials menu. Search results link to record details. The menu offers Light, Dark, System, and Sign out. System tracks the device preference and the selected mode survives reloads. Signed-out pages show the email-and-password sign-in form.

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
- Attribution showing who added each record and activity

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

Record and activity surfaces show who added the item.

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

### Sign-in and shared navigation

- Signed-out users see the sign-in screen on every page.
- The top-bar search finds Organizations, Contacts, and Deals by partial name, without case sensitivity. Its dropdown groups matches by record type and links to each detail page.
- The signed-in user's initials open a menu with Light, Dark, and System theme choices and a sign-out action.
