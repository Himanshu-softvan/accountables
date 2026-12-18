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
