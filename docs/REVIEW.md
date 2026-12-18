# Review policy

Every change is reviewed against this policy before it merges. The reviewer reports its findings and doesn't change any code.

## Passes

Make a separate pass over every change for each of these:

- **Bugs:** the code does what it's meant to, including when something goes wrong.
- **Security:** no secrets or personal data are exposed, and nobody can do what they shouldn't.
- **Matches the specifications and plan:** the change does what `docs/spec.md`, the relevant `docs/specs/` area files, and `plan.md` say, with nothing missing and nothing extra.
- **Matches the specifications:** flag code that implements behavior not described in `docs/spec.md` or the relevant `docs/specs/` area files.
- **Matches STANDARDS.md:** check the change against `docs/STANDARDS.md`.
- **Theme and responsive UI:** verify text contrast on colored surfaces in both themes and check laptop, tablet, and phone viewports for page-level overflow.

## Important

An Important finding must be fixed before the change merges. A finding is Important if the change breaks behavior that should work, leaks data or breaks a rule in AGENTS.md.

## Nits

A nit is a small point, such as style or naming, that doesn't block the merge. Report at most five per review.
