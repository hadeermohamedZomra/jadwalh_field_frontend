# Quote PDF Viewer — Frontend Architecture

This document describes how the **Print / Save as PDF** flow works in the React app. It covers frontend behavior only (routing, auth headers, fetching, rendering, caching, and errors).

## Problem this solves

The PDF API requires a `Bearer` token and lives on a different origin than the SPA. You cannot reliably open the raw API URL in a new tab — the browser will not attach the auth token on a top-level navigation.

An alternative used elsewhere in the app (`SendQuoteEmailModal`) fetches the PDF as a `Blob`, creates a temporary `blob:` URL, and opens it. That works for a one-off preview, but **refreshing a `blob:` tab does not re-call the API** — the URL is an in-memory snapshot that is eventually revoked.

The solution is a dedicated in-app route (`/quotes/:quoteId/pdf`) that re-fetches the PDF on every mount/refresh.

## User entry point

| UI action | Menu label (i18n key) | Handler | Behavior |
|-----------|----------------------|---------|----------|
| Quote detail → More → **Print / Save as PDF** | `quotes.detail.printOrSavePdf` | `handlePrint` in `QuoteDetailsPage.tsx` | Opens `/quotes/{id}/pdf` in a new tab |
| Quote detail → More → **Preview as client** | `quotes.detail.previewAsClient` | `handlePreview` | Opens `{clientHubOrigin}/{tenant}/clienthub/quotes/{uuid}?preview=1` in a new tab (see below) |

Wiring chain:

```
QuoteDetailsHeaderActions (print_or_save_pdf)
  → onPrint
  → QuoteDetailsPage.openQuotePdfInNewTab()
  → window.open(`/quotes/${id}/pdf?lang=…`, "_blank")
```

Language is taken from `localStorage.getItem("lang")` and passed as `?lang=` when present.

## Route registration

The PDF viewer is a **bare full-screen route** — it renders outside the main `Layout` (no header/sidebar).

```
RouteScrollRestoration
└── /quotes/:quoteId/pdf          ← sibling of Layout, not a child
    └── ProtectedRoute
        └── RequirePermission (clients.service_requests.show)
            └── QuotePdfViewerPage
```

Files:

- `apps/react-app/src/routes/config.tsx` — `routeConfig.quotePdf`
- `apps/react-app/src/routes/index.tsx` — route element tree above

`ProtectedRoute` ensures the user is authenticated (token + tenant available). The permission matches the quote detail page.

## End-to-end flow

```mermaid
sequenceDiagram
  participant User
  participant QuoteDetailsPage
  participant NewTab as PDF tab (/quotes/:id/pdf)
  participant RQ as React Query
  participant Fetch as fetchQuotePdfAsBlob
  participant API as Member quotes PDF API

  User->>QuoteDetailsPage: More → Print / Save as PDF
  QuoteDetailsPage->>NewTab: window.open(/quotes/:id/pdf)
  NewTab->>RQ: useQuery on mount
  RQ->>Fetch: queryFn (with AbortSignal)
  Fetch->>API: GET …/quotes/:id/pdf (Bearer + cache bust)
  API-->>Fetch: application/pdf body
  Fetch-->>RQ: Blob
  RQ-->>NewTab: blob data
  NewTab->>NewTab: URL.createObjectURL(blob)
  NewTab->>User: Full-screen iframe (browser PDF viewer)

  User->>NewTab: Browser refresh (F5)
  Note over NewTab,API: Component remounts → entire flow repeats → fresh PDF
```

## PDF fetcher — `fetchQuotePdfAsBlob`

**File:** `apps/react-app/src/services/quote-service.ts`

Uses the native `fetch` API (not Axios) so the response can be read as a `Blob`.

| Concern | Implementation |
|---------|----------------|
| URL | `{apiBase}/{tenant}/member/quotes/{quoteId}/pdf?lang=…&_={timestamp}` |
| Auth | `Authorization: Bearer {token}` from `getAuthToken()` |
| Language | `Accept-Language` header + optional `lang` query param |
| Cache busting | `cache: "no-store"`, `Cache-Control: no-cache`, `Pragma: no-cache`, and a `_=` timestamp query param on every request |
| Cancellation | Optional `AbortSignal` passed from React Query — aborts in-flight requests on unmount/remount |
| Success | Returns `res.blob()` |
| Failure | Throws `QuotePdfError` with `status` (HTTP code) and optional server `message` from JSON error bodies |

```ts
export class QuotePdfError extends Error {
  status: number;
}
```

## Viewer page — `QuotePdfViewerPage`

**File:** `apps/react-app/src/modules/quotes/QuotePdfViewerPage.tsx`

### Inputs

- **Route param:** `:quoteId` → parsed to a numeric ID; invalid IDs show a not-found error.
- **Language:** `?lang=` search param, falling back to `localStorage.getItem("lang")` (same source the Axios interceptor uses).

### Data fetching (React Query)

```ts
useQuery({
  queryKey: ["quotes", "pdf", validId, lang],
  queryFn: ({ signal }) => fetchQuotePdfAsBlob(validId!, lang, signal),
  retry: false,
  staleTime: 0,
  gcTime: 0,
  refetchOnMount: "always",
});
```

- **`staleTime: 0` / `gcTime: 0`** — no retained cache; each visit is treated as needing fresh data.
- **`refetchOnMount: "always"`** — always hits the API when the page mounts (including browser refresh).
- **`retry: false`** — errors surface immediately to the error UI.

A secondary query (`useViewQuoteById`) loads quote metadata only to set `document.title` to the quote number.

### Blob → iframe lifecycle

1. When the query returns a `Blob`, an effect calls `URL.createObjectURL(blob)`.
2. The object URL is stored in component state and passed to a full-screen `<iframe>`.
3. On blob change or unmount, `URL.revokeObjectURL` runs in the effect cleanup.
4. The iframe uses `key={objectUrl}` so the browser PDF viewer remounts when the URL changes.

The iframe uses the browser’s native PDF viewer (print, download, zoom) — no custom PDF renderer.

### UI states

| State | What the user sees |
|-------|-------------------|
| Loading | Centered spinner (`quotes.pdf.loading`) while fetching or until the object URL is ready |
| Success | Full-screen iframe (`h-screen w-screen border-0`) |
| Error | Centered card with warning icon, localized title/reason, and **Try again** button (`refetch()`) |

Loading stays visible for the **entire fetch** — the old PDF is not shown while a new one is loading.

### Error mapping

| HTTP status | i18n key |
|-------------|----------|
| 401, 403 | `quotes.pdf.error.unauthorized` |
| 404 | `quotes.pdf.error.notFound` |
| 5xx | `quotes.pdf.error.server` |
| Other / network | `quotes.pdf.error.generic` |

Card title: `quotes.pdf.errorTitle` · Retry button: `quotes.pdf.retry`

## Why refresh always re-fetches

Three layers prevent stale PDFs:

1. **Route remount** — Browser refresh reloads the SPA; `QuotePdfViewerPage` mounts from scratch and React Query runs again.
2. **No query cache** — `staleTime: 0`, `gcTime: 0`, `refetchOnMount: "always"`.
3. **No HTTP cache** — Every API call uses a unique `_=` timestamp and `cache: "no-store"`.

## Preview as client (Client Hub)

`handlePreview` in `QuoteDetailsPage.tsx` opens the Client Hub quote detail in a new tab in bare preview mode:

```
QuoteDetailsHeaderActions (preview_as_client)
  → onPreview
  → QuoteDetailsPage.handlePreview()
  → window.open(`{origin}/{tenant}/clienthub/quotes/{uuid}?preview=1`, "_blank")
```

- `origin` = origin of `client_hub_login_url` from `useGetClientHubSettings()`.
- `{tenant}` = current staff tenant (`getAuthTenant()`).
- `{uuid}` = quote `uuid` from the show/view API (`mapApiToQuoteListItem` → `flat.uuid`).
- If the quote has no `uuid`, or `client_hub_login_url`/tenant is missing, a warning toast (`quotes.detail.previewUnavailable`) is shown instead.

## Related code (separate flow)

`SendQuoteEmailModal` also calls `fetchQuotePdfAsBlob`, but opens a one-time `blob:` URL directly (revoked after 60 seconds). That path does **not** use `QuotePdfViewerPage` and does not support refresh. The shared fetcher and `QuotePdfError` are backward compatible with that modal.

## File map

| File | Role |
|------|------|
| `QuoteDetailsPage.tsx` | Opens the PDF route from **Print / Save as PDF** |
| `QuoteDetailsHeaderActions.tsx` | Maps menu action `print_or_save_pdf` → `onPrint` |
| `quote-detail-actions.ts` | Defines which actions appear per quote status |
| `QuotePdfViewerPage.tsx` | Full-screen PDF viewer page |
| `quote-service.ts` | `fetchQuotePdfAsBlob`, `QuotePdfError` |
| `routes/config.tsx` | `routeConfig.quotePdf` |
| `routes/index.tsx` | Bare authenticated route registration |
| `messages/en.json`, `messages/ar.json` | `quotes.pdf.*` strings |

## Manual verification checklist

1. Open a quote → More → **Print / Save as PDF** → new tab at `/quotes/{id}/pdf` with PDF in iframe.
2. Refresh that tab → Network tab shows a new `GET …/pdf?_={newTimestamp}` (not from disk cache).
3. Edit the quote in another tab, refresh the PDF tab → updated content appears on first refresh.
4. Open `/quotes/999999/pdf` → not-found error with Try again.
5. **Preview as client** opens the Client Hub quote in a new tab with `?preview=1` (bare, read-only). If the quote `uuid` or Client Hub login URL is missing, a warning toast appears instead.
