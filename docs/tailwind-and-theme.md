# Tailwind and theme setup

## React app (Vite)

- **Tailwind v4** is used in CSS-first mode: `@import "tailwindcss"` in `apps/react-app/src/index.css`.
- **Content scanning**
  - App sources: listed in `apps/react-app/tailwind.config.js` (`content`: `./index.html`, `./src/**/*.{js,ts,jsx,tsx}`).
  - Monorepo shared UI: included via `@source "../../../packages/ui"` in `src/index.css`. Do not duplicate this path in `tailwind.config.js` content.
- **Build pipeline**: Both `@tailwindcss/vite` (in `vite.config.ts`) and `@tailwindcss/postcss` (in `postcss.config.mjs`) are present; the Vite plugin is the primary integration. PostCSS remains for any non-Vite CSS processing if needed.

## Next app

- **Tailwind v4** via `@import "tailwindcss"` in `apps/next-app/app/globals.css`.
- **Content**: No `tailwind.config.js`; Tailwind v4 discovers content from the Next.js build. If the app consumes `@jadwalh-field/ui`, ensure those components are in the dependency graph so their classes are scanned, or add an `@source` in `globals.css` pointing to the package path if classes are missing.

## Theme and design tokens

- **Tailwind theme (preferred)**: Colors and tokens are defined in Tailwind’s `@theme` (react-app: `@theme { }` in `index.css`; next-app: `@theme inline { }` in `globals.css`). This generates utility classes and CSS variables.
  - Use **Tailwind classes** in components: `text-foreground`, `text-muted`, `text-label`, `text-primary`, `text-primary-foreground`, `bg-primary`, `bg-background`, `bg-input`, `border-border`, `border-border-subtle`, `border-border-focus`, `text-accent`, `shadow-sm`, `rounded-sm`, `rounded-md`, etc.
  - Semantic names: `primary` (brand #060606), `foreground` (main text), `muted` (secondary text), `label`, `border`, `input` (input bg), `background` (surface/card), `accent`.
- **Legacy `:root`**: Kept for Syncfusion overrides and any raw CSS that still uses `var(--color-text-primary)` etc.; those map to the same values as `@theme`.
- **styled-components**: `apps/react-app/src/theme/index.ts` stays in sync with the same semantic values for any styled-components that use the theme object.
