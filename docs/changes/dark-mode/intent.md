# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- The layout is responsive on laptops, tablets and phones.
- No new dependencies unless the plan makes the case for one.

## Not in this change

- Following the device's own dark mode setting.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.

## Decisions

- The toggle appears in the header beside the avatar on every page.
- Dark mode uses the brand dark surfaces: page background `#04232E`, black panels and cards, and Sea Mist `#CDD8DB` ink on dark backgrounds.
- The success-criteria screenshots show Dashboard and Pipeline at 1440x900 in both light and dark mode.
