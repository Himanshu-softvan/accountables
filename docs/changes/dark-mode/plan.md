# Dark Mode Build Plan

This plan implements the dark-mode change in `docs/changes/dark-mode/intent.md` and follows `docs/spec.md` as the product-wide source of truth.

## Files that change

### Frontend theme

- `frontend/src/styles.css` - replace current color literals used for application surfaces, text, controls, borders, and chart-adjacent backgrounds with centrally defined theme tokens.
- `frontend/src/main.tsx` - initialize the saved theme before React renders, apply the theme attribute, and avoid a visible light-theme flash on dark-mode reloads.
- `frontend/src/App.tsx` - add the theme toggle beside the avatar on every page, manage the selected theme, persist it locally, and ensure all routes render through the active theme.
- `frontend/src/` - update any component-local colors or inline styles that bypass the shared theme tokens, including charts and SVG/chart elements.
- `frontend/src/test/` - add unit tests for theme initialization, toggle behavior, and persistence.

### End-to-end tests

- `e2e/accountable.spec.ts` - add a browser test that toggles between light and dark mode, verifies a visible theme change, reloads the page, and verifies the saved choice remains active.

### Visual verification

- `docs/changes/dark-mode/` - save 1440x900 screenshots of the Dashboard and Pipeline in light mode and dark mode.
- `docs/STATUS.md` - record the dark-mode implementation and verification status.

### Product documentation

- `docs/spec.md` - already updated to describe dark mode as product behavior.
- `docs/changes/dark-mode/intent.md` - source change intent and decisions.
- `docs/changes/dark-mode/plan.md` - this implementation plan.

## Order of work

### Phase 1: Theme foundation

1. Inspect every frontend color literal and identify shared surfaces, text, controls, table rows, dialogs, charts, cards, stages, follow-up states, and messages.
2. Add a single theme-token block to `frontend/src/styles.css`, with separate light and dark token values.
3. Define at minimum:
   - page background
   - panel and card surface
   - primary text and muted text
   - navigation and avatar surfaces
   - table and form surfaces
   - border and divider colors
   - control background and control text
   - danger, success, information, and warning states
   - chart and stage colors
4. Keep brand values in the token layer. Dark Sea Mist text and darkened/high-contrast variants must be used when required.
5. Preserve every existing light-mode visual value except for the small header toggle addition.

### Phase 2: Theme state and persistence

1. Add a no-dependency theme utility or small React state module.
2. Treat `light` as the default.
3. Read the local preference before the React application renders.
4. Apply the theme to a stable root attribute or document attribute.
5. Persist each toggle in local storage.
6. Do not follow `prefers-color-scheme`.
7. Do not add account, backend, database, or API theme state.

### Phase 3: Header toggle

1. Add a labeled theme control beside the avatar in `Shell`.
2. Make the control available on every route and detail page.
3. Make the control accessible with an English label and a clear pressed or checked state.
4. Update the visible icon or text immediately when the mode changes.
5. Preserve the existing header spacing and navigation behavior in light mode.

### Phase 4: Surface migration

1. Replace light-specific page, panel, text, form, modal, table, timeline, button, and state colors with theme tokens.
2. Ensure the Dashboard line chart, bar chart, funnel, KPI cards, follow-ups, and recent activity follow the active theme.
3. Ensure all six Pipeline columns, cards, late indicators, totals, and stage colors remain readable in both modes.
4. Ensure Organizations, Contacts, and Deals tables and detail pages use tokenized surfaces and text.
5. Ensure dialogs, delete confirmations, form validation, toast-like messages, and activity controls use theme tokens.
6. Verify hover, focus, selected, disabled, and error states have distinct contrast-safe states.
7. Do not introduce a dark-style layout that changes light-mode spacing or structure.
8. Provide responsive layouts for laptop, tablet and phone widths without page-level horizontal overflow.

### Phase 5: Unit coverage

1. Test the default theme is light.
2. Test a saved dark preference initializes dark mode.
3. Test a saved light preference initializes light mode.
4. Test toggling writes the new preference and updates the root theme attribute.
5. Test the toggle is rendered beside the avatar across representative routes.
6. Test chart, modal, table, and Pipeline components consume theme tokens rather than mode-specific hard-coded values by checking stable CSS variables or rendered theme attributes.
7. Keep tests tied to behavior and user-visible state, not implementation-only class names.

### Phase 6: Browser and visual verification

1. Add a Playwright test that starts in light mode or clears the saved preference.
2. Toggle to dark mode from the header.
3. Verify the document/theme state and a representative surface change.
4. Reload the page.
5. Verify dark mode remains selected.
6. Toggle back to light mode and verify the saved preference changes.
7. At 1440x900, capture:
   - Dashboard in light mode
   - Dashboard in dark mode
   - Pipeline in light mode
   - Pipeline in dark mode
8. Save the four screenshots under `docs/changes/dark-mode/` with clear names.
9. Inspect contrast and every chart/dialog/table state used on these pages.

### Phase 7: Final validation

1. Run `npm run format`.
2. Run `npm run check:quick`.
3. Run `npm run check`.
4. Fix all formatting, lint, type, coverage, complexity, secret, unit, and end-to-end failures.
5. Recheck that light mode matches its pre-change presentation apart from the toggle.
6. Update `docs/STATUS.md` with the dark-mode implementation and verification result.

## Risks

- **Light-mode regression:** replacing shared CSS or changing root variables could alter existing light colors or layout. Restrict changes to theme-token definitions and explicit theme attribute behavior, and compare screenshots before and after.
- **Dark text contrast:** brand bright colors can be unsuitable for small text or white-text controls. Use darkened or lightened variants according to contrast needs while keeping brand intent.
- **Flash of wrong theme:** reading the preference too late can flash light mode before React starts. Initialize the theme state before the first React render or from a small inline startup step.
- **Scattered overrides:** component-local hard-coded colors could leave a few screens incomplete. Search all frontend CSS and inline style values before completion and route them through shared tokens.
- **Chart readability:** SVG and chart libraries may use fixed fill or stroke values. Pass token values dynamically or configure chart themes for both modes.
- **Persistence scope:** local storage may contain stale or invalid values. Accept only `light` or `dark`; default to light for missing or invalid values.
- **Toggle availability:** detail routes and modal states must not hide or displace the header control. Keep the control in the shared shell.
- **No device theme:** the app must ignore device preference. Tests should prove it remains light unless the user selected dark.
- **Browser test isolation:** persisted theme state can leak between tests or leave a prior test's mode active. Clear relevant local storage or set an explicit mode in test setup.
- **Pipeline and table density:** dark surfaces can reduce readability or obscure late/error states. Check representative data at 1280x800 and the required 1440x900 screenshot viewport.
- **No new dependencies:** use React, local storage, CSS custom properties, and existing chart behavior. Add no package unless the implementation proves a mature dependency is necessary.
- **Static visual evidence:** screenshots must show real app data and the complete requested viewport, not loading or empty states.

## Proof

### Frontend unit tests

- Default theme is light.
- Invalid or missing local preference defaults to light.
- Saved dark preference initializes dark mode.
- Saved light preference initializes light mode.
- Toggling dark applies the dark root/document theme.
- Toggling light applies the light root/document theme.
- Toggling persists `dark` and `light` in local storage.
- Reload initialization reads the saved theme.
- The header toggle is present across representative routes.
- The toggle exposes an accessible name and pressed/checked state.
- Dark and light token values are present centrally and no selected component relies on an unthemed body/surface color.
- Dashboard chart values and colors remain data-correct after theme changes.
- Pipeline stage cards, late indicators, dialogs, tables, and form controls render under the active theme.

### End-to-end tests

- Start with no saved theme and verify light mode.
- Locate the toggle beside the avatar.
- Toggle to dark mode.
- Verify the document/root theme state changes.
- Verify representative navigation, panel, table, or chart surfaces change.
- Reload and verify dark mode remains active.
- Toggle back to light mode.
- Reload and verify light mode remains active.
- Navigate from Dashboard to Organizations, Contacts, Deals, and Pipeline and verify the toggle and theme remain active.
- Open a dialog or form and verify the active theme applies.
- Open the Pipeline and verify its cards and stage surfaces use the active theme.
- Check both modes at 1440x900 with no browser console errors.
- Run `npm run check`.
- Save Dashboard and Pipeline screenshots in both modes under `docs/changes/dark-mode/`.
