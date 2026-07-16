# AGENTS.md — jadwalh_field_frontend

## Monorepo structure

- **Root**: npm workspaces (`"workspaces": ["apps/*", "packages/*"]`).
- **Apps**: `apps/react-app` (Vite 5, production) on port 3000; `apps/next-app` (Next.js 16) on port 3001.
- **Packages** (all `@jadwalh-field/*`): `api`, `hooks`, `utils`, `ui`, `fonts`.
- Internal packages are directly imported via workspace symlinks (no build step needed for them).

## Dev commands

| Command | What it does |
|---------|-------------|
| `npm run dev:react` | Start Vite dev server (port 3000) |
| `npm run dev:next` | Start Next.js dev server (port 3001) |
| `npm run dev:all` | Both apps concurrently |
| `npm run build` | Build all workspaces |
| `npm run build --workspace=apps/react-app` | Build just react-app |

**First-time setup for react-app**: `npm run dev` (or `predev` hook) auto-copies `.env.example` → `.env` if `.env` is missing. Next-app needs its own `apps/next-app/.env.local` manually — copy from `apps/next-app/.env.local` (already present) or create with `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_BASE_URL`.

## Testing

- **E2E only** (Playwright): `npm run test:e2e` (from `apps/react-app`).
- **No unit test framework** is set up in this repo.
- Playwright runs against `localhost:3000` by default (`PLAYWRIGHT_BASE_URL` to override).
- Script wrapper `scripts/run-e2e.mjs` suppresses `NO_COLOR`/`FORCE_COLOR` conflicts from IDE-injected env vars.
- E2E variants: `test:e2e:ui` (Playwright UI mode), `test:e2e:headed`, `test:e2e:chromium`, `test:e2e:safari`.
- **next-app has no test setup** — no Playwright config, no test files.

## Linting & formatting

- ESLint flat config in each app. **`no-console` and `no-debugger` are errors**; `@typescript-eslint/no-explicit-any` is off.
- Prettier is the VS Code formatter (configured in `.vscode/settings.json`). Format-on-save + ESLint fix-on-save enabled.
- No repo-wide lint script — each app manages its own ESLint.

## CI/CD

- GitHub Actions on push to `dev` / `staging` / `demo` / `main`.
- Builds Docker image via `.docker/frontend/Dockerfile` (builds **only react-app**).
- Builds client-hub Docker image via `.docker/next-app/Dockerfile` (next-app).
- Deploys to self-hosted runners (`runners-grp-field-dev` / `runners-grp-field-prod`), Docker containers behind nginx.
- Retry strategy: attempt 1 (cached), attempt 2 (no-cache), fallback (no-cache, longer timeout).
- **react-app** job `Build-and-deploy` → host ports 8002/8001/8000.
- **client-hub** job `Build-and-deploy-client-hub` → host ports 8003/8004/8005/8006 (container port 3001).

## next-app (Next.js 16)

- **Different i18n library**: next-app uses `i18next` + `react-i18next` (not `react-intl` like react-app). Use `useTranslation()` / `t('key')` from `react-i18next`. Messages live in `messages/{en,ar}.json`.
- **Different TanStack Query defaults**: `staleTime: 5 * 60 * 1000` (5 min) in `QueryProvider.tsx`. Not the aggressive `staleTime: 0` / `gcTime: 0` / `refetchOnMount: 'always'` used in react-app.
- **Has its own `lib/axios-instance.ts`** that uses `createAxiosInstance` from `@jadwalh-field/api`. Not the shared `src/lib/axios-instance` from react-app.
- **Build**: `next build --webpack` (explicitly uses webpack, not turbopack). Docker uses `output: 'standalone'` in `next.config.mjs`.
- **transpilePackages**: `@jadwalh-field/api`, `@jadwalh-field/hooks`, `@jadwalh-field/utils`, `@jadwalh-field/ui`.
- **Route structure**: App Router (`app/clienthub/*` for feature pages) with a parallel route config in `app/routes/config.tsx`.
- **Server components supported**: `user-service.server.ts` uses `'use server'` actions with cookie-based auth via `next/headers`.
- **Syncfusion**: License registered in `SyncfusionProvider.tsx` (different license key from react-app). CSS imports from `@syncfusion/ej2-*/styles/material.css`.
- **No loadCldr / CLDR setup** — next-app does NOT sync Syncfusion calendar localization like react-app does.
- **Middleware**: `proxy.ts` matcher excludes `api`, `_next`, `_vercel`, and files with dots.
- **Font**: Vazirmatn from `@jadwalh-field/fonts`, imported via `@import` in `globals.css`.

## Syncfusion

- License key is embedded in `apps/react-app/src/syncfusion-license.ts` and loaded as a module script in `index.html` **before** `main.tsx` — this ordering is critical.
- `syncfusion-cldr.ts` loads CLDR data for localization and patches `ar` to use Latin digits.
- All Syncfusion packages are pinned to `32.1.24` in root `overrides`. Do not upgrade individually.

## Tech stack quirks

- **Tailwind v4**: CSS-first mode via `@import "tailwindcss"` in `index.css`/`globals.css`. Shared UI (`@jadwalh-field/ui`) classes are picked up via `@source` directive, not the `content` array.
- **Bilingual (en/ar)**: react-app uses `react-intl` v8 (`intl.formatMessage({ id })`). next-app uses `i18next` + `react-i18next` (`t('key')`). Always add both `en.json` and `ar.json` entries. RTL uses `ms-*`/`me-*`, `flex-row-reverse`, etc.
- **State rules**: Server data → TanStack Query. UI/session/auth → Redux Toolkit. Form state → React Hook Form. No Zustand.
- **Vite caching**: Dev/preview servers enforce `no-store, no-cache, must-revalidate` headers to avoid stale module graph on normal refresh.

## Detailed project conventions

See `.cursor/skills/skill.md` for exhaustive patterns: component conventions, API/data patterns, payment schedule, custom fields, PDF handling, permissions, and more.
