/**
 * Tailwind v4 config (react-app).
 * Content scanning: app files are listed here; monorepo shared UI is included
 * via @source in src/index.css. See docs/tailwind-and-theme.md.
 * @type {import('tailwindcss').Config}
 */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {},
  },
  plugins: [],
}
