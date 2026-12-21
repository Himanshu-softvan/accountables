# Improve the harness

Run this at Deploy, after the review fixes and before the merge.

1. Look at what went wrong on this change: the review's findings, what the person corrected and what the checks caught.
2. For a mistake that has happened twice, add the correction to AGENTS.md or docs/REVIEW.md, or suggest a change to docs/STANDARDS.md for the person to make. If a tool can catch it, add it to the checks instead. For PostgreSQL migration security findings, add a backend test that checks the required database security property on every table the migration manages.
3. Remove anything out of date.
4. Improve this file, so that the next round makes a better change. Keep this as the last step.

At every round, add a check for a mistake that can be automated, and remove superseded counts or outdated status notes. Keep tests specific to migration behavior and preserve SQLite test support when a PostgreSQL-only change is added.
