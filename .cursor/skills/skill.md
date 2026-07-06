# Jadwalh Field Frontend — Project Skills Reference

## Monorepo Structure
- **Root**: npm workspaces with `apps/react-app`, `apps/next-app`, `packages/ui`, `packages/hooks`, `packages/utils`, `packages/api`.
- Internal packages are imported as `@jadwalh-field/ui`, `@jadwalh-field/hooks`, `@jadwalh-field/utils`, `@jadwalh-field/api`.
- Always import shared components from `@jadwalh-field/ui` (e.g. `Modal`, `SidePanel`, `SyncfusionButton`, `SyncfusionInput`, `SyncfusionCheckbox`, `DropdownMenu`) before creating custom ones.

## Core Stack
| Concern | Library |
|---|---|
| Framework | React 19 (functional components only) |
| Language | TypeScript — strict, explicit interfaces for all Props |
| Bundler | Vite 5 |
| Styling | Tailwind CSS v4 (utility-first, no inline styles) |
| Routing | React Router DOM v7 (`useNavigate`, `useParams`, `useLocation`) |
| Server state | TanStack Query v5 (`useQuery`, `useMutation`, `useInfiniteQuery`) |
| Client state | Redux Toolkit + React Redux (`useSelector`, `useDispatch`) |
| Forms | React Hook Form v7 |
| HTTP | Axios — use the shared `instance` from `src/lib/axios-instance`; never create a new axios instance |
| i18n | react-intl v8 — all user-facing strings via `useIntl` / `intl.formatMessage({ id })` |
| Notifications | react-toastify (`toast.success`, `toast.error`, `toast.info`) |
| Dates | Day.js |
| Drag & Drop | @dnd-kit/core + @dnd-kit/sortable + @dnd-kit/modifiers |
| UI Components | Syncfusion ej2-react-* (buttons, inputs, dropdowns, calendars, grids, schedule) |
| Icons | react-icons/hi2 (Heroicons 2), react-icons/fi (Feather) |

## File & Folder Conventions
- Features live under `src/modules/{feature}/` (e.g. `quotes`, `invoices`, `clients`, `jobs`).
- API service hooks live in `src/services/{feature}-service.ts`.
- Types live in `src/modules/{feature}/types.ts`.
- i18n message keys live in `src/messages/en.json` and `src/messages/ar.json` — always add both.
- Shared utilities live in `src/utils/`.
- Global Redux slices live in `src/store/`.

## API & Data Fetching Patterns
- Wrap all API calls in TanStack Query hooks exported from `src/services/`.
  - `useQuery` for reads, `useMutation` for writes.
  - Pass `signal` from `queryFn` to axios for cancellation.
- Use `getApiBase()` and `getAuthTenant()` from `@jadwalh-field/utils` to build URLs.
- Always attach `Authorization: Bearer ${getAuthToken()}` header to mutating requests.
- Map raw API responses through typed mapper functions (e.g. `mapApiToQuoteListItem`) — never expose raw backend shapes to the UI.
- For file uploads use `FormData` — do not use JSON body.
- To fetch binary files (PDFs etc.) use `responseType: 'blob'` + `Authorization` header, create an object URL and open with `window.open(url, '_blank', 'noopener,noreferrer')`, then revoke via `setTimeout(() => URL.revokeObjectURL(url), 60_000)`.

## State Management Rules
- **Server state** (API data): TanStack Query — never put API responses in Redux.
- **UI / session state** (auth, profile, permissions): Redux Toolkit slices.
- **Form state**: React Hook Form — never use `useState` for individual form fields.
- **Local ephemeral state** (modal open, tab, draft): `useState` / `useReducer` inside the component.
- Do NOT use Zustand — it is not installed in this project.

## Internationalization (i18n) Rules
- **Never hardcode user-facing strings** — always use `intl.formatMessage({ id: "..." })`.
- The app is bilingual: English (`en`) and Arabic (`ar`).
- Arabic uses RTL layout — detect with `intl.locale === "ar"` or `intl.locale.startsWith("ar")`.
- Apply `dir="rtl"` / `dir="ltr"` and use `ms-*` / `me-*` (margin-start/end) instead of `ml-*` / `mr-*` so layout flips correctly.
- Use `isRTL` / `isAppRtl` boolean prop/variable to conditionally apply RTL class variants.
- For element ordering in RTL use `flex-row-reverse` or logical CSS classes.
- Add new message keys to **both** `en.json` and `ar.json` simultaneously.
- Key naming convention: `{module}.{section}.{concept}` — e.g. `quotes.detail.paymentSummary`.

## Component Patterns
- All components are functional with explicit TypeScript `interface XxxProps {}`.
- Export named functions, not default exports.
- Use `useCallback` for handlers passed as props; use `useMemo` for derived values.
- Handle all three states locally per component: **loading** (skeleton / spinner), **error** (inline message), **empty** (placeholder text).
- Permission gates: `useHasPermission("resource.action")` from `src/hooks/usePermission` — render nothing or disable buttons when permission is absent.
- Use `react-toastify` for all success/error feedback after mutations.

## Forms
- Use React Hook Form's `useForm`, `Controller`, `register`, `handleSubmit`, `formState`.
- Validate with inline rules or Zod schemas.
- Use `getBackendErrorMessage(error)` from `src/utils/form-errors` to extract server error messages and show them via `toast.error`.
- Use `FormData` for any form that includes file uploads.

## Tailwind CSS Rules
- Mobile-first: base styles are mobile, override with `md:`, `lg:` breakpoints.
- Use design-system color tokens from the project (`#111827`, `#374151`, `#6B7280`, `#4F46E5`, `#E5E7EB`, etc.) — do not introduce new arbitrary colors.
- Use `gap-*`, `flex`, `grid` for layout — avoid absolute positioning unless necessary.
- Logical margin/padding (`ms-*`, `me-*`, `ps-*`, `pe-*`) for RTL compatibility.
- Do not use inline `style={{}}` except for dynamic numeric values (e.g. `style={{ width: '${pct}%' }}`).

## Syncfusion Components
- Always use the React wrappers (`ej2-react-*`), never the plain JS classes directly.
- Use `SyncfusionButton`, `SyncfusionInput`, `SyncfusionCheckbox` from `@jadwalh-field/ui` (which wrap the ej2 components with project-level defaults).
- Pass `enableRtl={isArabic}` to all Syncfusion components when inside a bilingual context.
- Pin all Syncfusion packages to the same version (`32.1.24`) — do not upgrade individually.

## Payment Schedule Pattern
- Backend sends flat fields: `payment_schedule_mode`, `payment_schedule_value`, `monetary_value`, `payment_schedule_description`, `is_deposit_required`, `payment_schedule_rows[]`.
- `quote-service.ts` maps these into a `PaymentSchedule` object (see `types.ts`).
- The **first payment** is always the root object fields (`value`, `monetary_value`, `description`, `is_deposit_required`).
- **Subsequent payments** come from `payment_schedule_rows[]`.
- Render as a table with columns: % of job, description (auto-labelled "Payment N" when description is null), total amount.
- Show a "Required quote deposit" badge on the first row when `is_deposit_required === true`.

## Custom Fields Pattern
- Custom fields come from `quote.customFields` (parsed by `parseClientCustomFieldViewRows`).
- Types: `text`, `boolean`, `dropdown`, `number`, `date`.
- Render via `QuoteCustomFieldsCard` — do not inline custom field rendering in page components.

## PDF Handling
- Quote PDF: call `GET member/quotes/view/:id` with `responseType: 'blob'` + auth header → create blob URL → `window.open` in new tab.
- Invoice PDF: call `GET member/invoices/:id/pdf` or use the pre-signed URL from `invoice.pdf.url`.
- Filename convention: `quote_{number}.pdf`, `invoice_{number}.pdf` (strip leading `#`).

## Permissions
- Use `useHasPermission("resource.action")` — actions are `store`, `update`, `delete`, `show`, `view`.
- Render edit/delete UI only when `hasUpdate || hasStore` / `hasDestroy` is true.
- Never block reads — show the page and let the API return 403 if needed.



