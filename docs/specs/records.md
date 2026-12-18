## Records

Every record stores its created and updated timestamps, the email of the user who created it, and the email of the user who last changed it. This attribution applies to Organizations, Contacts, Deals, and Activities. The user who creates a record is taken from the authenticated session.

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
