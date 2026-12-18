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
