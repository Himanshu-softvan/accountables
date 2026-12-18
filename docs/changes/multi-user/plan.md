# Plan: split the product specification by area

1. Preserve the existing product specification text in one file per product area under `docs/specs/`.
2. Replace `docs/spec.md` with a short product summary and links to every area file.
3. Update `AGENTS.md` so contributors read the summary first and then only the area files touched by the current change, and keep affected specification files current in that change.
4. Update `docs/REVIEW.md` so specification review covers the relevant area files.
5. Update `docs/STATUS.md` to describe the new specification layout.
