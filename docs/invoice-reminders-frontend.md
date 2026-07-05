# Invoice Reminders (Calendar) — Frontend

This document describes the frontend implementation of **invoice reminders** on the
calendar: the three popups (overview popover, details modal, edit modal), the data
flow between the calendar events feed and the dedicated reminder endpoints, and the
business rules baked into the UI.

It is the reference for anyone extending or debugging reminder behavior. It records
not just *what* the code does, but *why* the non-obvious decisions were made.

---

## 1) Feature overview

Invoice reminders are lightweight items rendered on the calendar alongside regular
events (jobs / service-request visits). A reminder nudges the user to create an
invoice for a completed job. From the calendar the user can:

- **View** a quick overview (draggable popover) on click.
- **Open full details** (tabbed modal: Info + Client).
- **Edit** the reminder (details text, schedule, assignees).
- **Reassign** team members inline with auto-save.
- **Reschedule** by drag-and-drop on the calendar (date/time change).
- **Delete** the reminder.
- **Create an invoice** prefilled from the reminder's client/job.

### Component map

| File | Responsibility |
|---|---|
| [InvoiceReminderPopover.tsx](../apps/react-app/src/modules/calendar/components/reminder/InvoiceReminderPopover.tsx) | Small draggable popover shown on reminder click (overview + inline assignee edit). |
| [ReminderDetailsModal.tsx](../apps/react-app/src/modules/calendar/components/reminder/ReminderDetailsModal.tsx) | Full "Invoice Reminder Details" modal with Info / Client tabs, delete, create-invoice. |
| [EditReminderModal.tsx](../apps/react-app/src/modules/calendar/components/reminder/EditReminderModal.tsx) | `react-hook-form` modal to edit details, schedule, and assignees. |
| [reminders-service.ts](../apps/react-app/src/services/reminders-service.ts) | React Query hooks for the dedicated reminder endpoints (view / update / delete). |
| [calendar-events-service.ts](../apps/react-app/src/services/calendar-events-service.ts) | Calendar feed (`events`, `unscheduled`, `reminders`) + optimistic event updates. |
| [calendar-events-mapper.ts](../apps/react-app/src/modules/calendar/utils/calendar-events-mapper.ts) | API ⇄ internal model mapping + payload builders. |
| [use-schedule-handlers.ts](../apps/react-app/src/modules/calendar/hooks/use-schedule-handlers.ts) | Syncfusion schedule event handlers, including drag-and-drop reschedule. |
| [types.ts](../apps/react-app/src/modules/calendar/types.ts) | `CalendarReminder`, `ScheduleVisit`, `INVOICE_REMINDER_MODULE`, type guards. |

---

## 2) Data sources & flow

There are **two** data sources for a reminder, used at different stages:

1. **Calendar events feed** (`GET .../member/calendar/events`) — returns a
   `reminders[]` array used to render items on the calendar. This is partial data
   (enough for the calendar tile + overview popover).
2. **Reminder view endpoint** (`GET .../member/reminders/view/{id}`) — returns the
   full reminder including the client object and all client addresses. Fetched
   lazily when the **details modal** opens.

```mermaid
flowchart TD
  Feed["GET /calendar/events"] -->|"reminders[]"| Mapper["apiReminderToCalendarReminder"]
  Mapper --> CR["CalendarReminder (internal model)"]
  CR --> Popover["InvoiceReminderPopover"]
  CR --> Tile["Calendar tile (ScheduleVisit)"]
  CR --> Details["ReminderDetailsModal"]
  CR --> Edit["EditReminderModal"]
  Details -->|"on open, by id"| View["GET /reminders/view/{id}"]
  View --> Details
  Edit -->|"PUT /reminders/{id}"| Update["useUpdateReminder"]
  Popover -->|"PUT (assignees)"| Update
  Details -->|"DELETE /reminders/{id}"| Delete["useDeleteReminder"]
```

The details modal **prefers `view` data** and falls back to the lighter
`CalendarReminder` while the request is in flight, so the modal renders instantly
and enriches once loaded.

---

## 3) Backend endpoints

| Hook | Method / URL | Purpose |
|---|---|---|
| `useGetReminderView(id)` | `GET /v1/{tenant}/member/reminders/view/{id}` | Full reminder incl. client + addresses. |
| `useUpdateReminder()` | `PUT /v1/{tenant}/member/reminders/{id}` | Update details, schedule, assignees. |
| `useDeleteReminder()` | `DELETE /v1/{tenant}/member/reminders/{id}` | Delete a reminder. |

### Update payload (`UpdateReminderPayload`)

```ts
interface UpdateReminderPayload {
  details?: string | null;
  start_date: string | null;   // null when is_schedule_later
  end_date: string | null;     // null when is_schedule_later
  start_time: string | null;   // null when is_schedule_later or is_any_time
  end_time: string | null;     // null when is_schedule_later or is_any_time
  is_any_time: boolean;
  is_schedule_later: boolean;
  user_ids?: number[] | null;  // assignees
}
```

### Cache invalidation

- `useUpdateReminder` invalidates both `["calendar", "events"]` and the specific
  `["reminder", "view", id]` query on success.
- `useDeleteReminder` invalidates `["calendar", "events"]`.

---

## 4) Key model decisions

### 4.1 `module_id` vs `job_id` (the most important rule)

A reminder belongs to a **module**, which is either a `job` or a `service_request`:

- `module_type` — `"job"` or `"service_request"`.
- `module_id` — the **parent entity's own ID** (the job ID when `module_type="job"`,
  the service-request ID when `module_type="service_request"`).
- `module_title` — the **human-readable** number/title of that parent (e.g. the job
  number string shown to the user).

The `job_id` field on the calendar feed is **unreliable for reminders — it commonly
arrives as `0`**. The real navigable ID lives in `module_id`.

Therefore, anywhere we need the job/entity id (navigation links, create-invoice) we
resolve it with a fallback chain:

```ts
const jobNavId = reminder.jobId || reminder.moduleId || 0;
```

> Pitfall: A guard like `if (!reminder.jobId) return;` will silently no-op for
> reminders because `jobId` is `0`. This was the root cause of the "Create invoice
> button does nothing" bug. Guard on `clientId` and resolve the job id via the
> fallback chain instead.

### 4.1b `ScheduleVisit.Id` must be the reminder pk (not `module_id`)

Syncfusion uses `ScheduleVisit.Id` as the unique event key in `eventSettings.dataSource`.
For invoice reminders this **must** be the reminder's own primary key (`api.id`), **not**
`module_id` (the parent job id). Multiple reminders for the same job share the same
`module_id`; reusing it as `Id` causes stacked duplicate tiles and click handlers that
always resolve to the first reminder in the feed.

```ts
// calendar-events-mapper.ts — apiReminderToScheduleVisit
Id: resolveReminderPrimaryKey(api), // api.id, never module_id alone
JobId: api.module_id,                 // parent job — navigation only
Reminder: { id: api.id, moduleId: api.module_id, ... },
```

Click resolution in `resolveScheduleVisitFromEventData` matches invoice reminders by
`visit.Reminder.id` first, then falls back to `visit.Id`.

The feed is deduped by reminder pk (`dedupeRemindersById`) before mapping. If
`GET /calendar/events` still returns duplicate rows for the same `id` after a hard
refresh, capture the response and escalate to backend.

### 4.2 `module_title` preferred over `job_number` (use `||`, not `??`)

`job_number` from the calendar feed can be an **empty string** (`""`). The mapper
normalizes it (`String(api.job_number ?? "").replace(/^#/, "")`), so it can be `""`.

Because `""` is a valid (but useless) value, `??` will **not** fall through it.
Display logic must use `||` so empty strings fall back correctly:

```ts
const label =
  reminder.moduleTitle ||           // preferred, human-readable
  reminder.jobNumber ||             // may be ""
  (jobNavId > 0 ? String(jobNavId) : "");
```

### 4.3 Schedule semantics: `is_schedule_later` vs `is_any_time`

| Flag | Meaning | Dates | Times |
|---|---|---|---|
| `is_schedule_later = true` | Unscheduled (in the side panel) | cleared (`null`) | cleared (`null`) |
| `is_any_time = true` | Has a date but no specific time (all-day) | set | cleared (`null`) |
| both false | Fully scheduled | set | set |

Reminders with `is_schedule_later = true` are mapped into the unscheduled side panel
via `apiReminderToUnscheduledVisit` (they are excluded from the calendar grid). Click
opens the invoice reminder popover; drag onto the grid calls `updateReminder`.

Rules enforced in `EditReminderModal`:

- Turning **Schedule later** on forces **Anytime** on and disables date+time inputs.
- **Anytime** on disables only the time inputs.
- `end_date` is kept `>= start_date`; `end_time` must be `> start_time`.

### 4.4 Read-modify-write payloads

Partial updates (drag/drop reschedule, inline assignee change) must still send a
**complete** `UpdateReminderPayload`. `reminderToUpdatePayload(reminder, overrides)`
builds the full payload from the current `CalendarReminder` and applies only the
changed fields:

```ts
updateReminder.mutate({
  id: reminder.id,
  payload: reminderToUpdatePayload(reminder, { user_ids: nextIds }),
});
```

### 4.5 All-day end-date off-by-one (Syncfusion convention)

Syncfusion stores an all-day event's `EndTime` as **midnight of the next day** (so
the tile renders on the correct day band). When writing back to the API we subtract
1 ms to recover the intended calendar end-date:

```ts
end_date: isAllDay
  ? formatDateKey(new Date(visit.EndTime.getTime() - 1))
  : formatDateKey(visit.EndTime),
```

---

## 5) UI behavior decisions

### 5.1 Overview popover ([InvoiceReminderPopover](../apps/react-app/src/modules/calendar/components/reminder/InvoiceReminderPopover.tsx))

- **Draggable** via a header grip; clamped to the viewport.
- **Job number is a link** (`Job #<n>`) using the `jobNavId` fallback; navigates to
  `/jobs/{id}`.
- **Client name is a link** to `/clients/{id}`.
- **Assignees use a chip-combobox** (mirrors `TeamAssignField`): chips with remove
  buttons, an inline search input, and a checkmark dropdown.
- **Auto-save**: adding/removing a member immediately fires
  `updateReminder.mutate(...)`. There is intentionally **no Save button** — local
  `selectedTeamIds` state updates optimistically and persists in the same action.
- **Create invoice** link is hidden when `module_type === "service_request"`.

### 5.2 Details modal ([ReminderDetailsModal](../apps/react-app/src/modules/calendar/components/reminder/ReminderDetailsModal.tsx))

- Lazy-loads `useGetReminderView(id)` on open; renders from `CalendarReminder` while
  loading, then enriches from `view`.
- Two tabs: **Info** (details, job link, assignees) and **Client** (name, phone,
  email, and every client **property/address**).
- Header shows a **time range** (`start – end`) when both exist, otherwise the start
  time, otherwise "Anytime".
- **Active tab** uses the system accent indigo (`#4F46E5`) to match link styling.
- **Create invoice** primary button hidden when the reminder is completed **or** when
  `module_type === "service_request"`.
- Delete goes through the shared `DeleteConfirmationModal`.

### 5.3 Edit modal ([EditReminderModal](../apps/react-app/src/modules/calendar/components/reminder/EditReminderModal.tsx))

- `react-hook-form` with `Controller`-wrapped Syncfusion inputs.
- Job / Client / Address render as **clickable links** (job label includes `#`).
- Layout order in the Schedule section: **Schedule later → dates → Anytime → times**,
  so each checkbox sits directly above the inputs it governs.
- Assignees use the same **chip-combobox** as the popover, but here selection is held
  in form state (`userIds`) and persisted on **Save** (single PUT), not per-toggle.

### 5.4 Create-invoice navigation

All entry points navigate to the shared invoice form with query params; the form's
`from_job` prefill only **requires `client_id`** (`job_id` is optional):

```
/invoices/new?from_job=1&client_id=<id>&job_id=<id?>&client_name=<name?>
```

`job_id` is appended only when `> 0`. This is why service-request reminders (no job)
hide the button rather than send a wrong id.

---

## 6) Drag-and-drop reschedule

Reminders are draggable like normal events. The schedule handlers branch on
`isInvoiceReminderVisit(visit)`:

| Action | Handler | Result |
|---|---|---|
| Move within calendar (date/time) | `handleActionComplete` | `updateReminder` with new dates/times (or all-day → `is_any_time`). |
| Drop onto the **unscheduled panel** | `handleEventDragStop` | `updateReminder` with `is_schedule_later: true`, dates/times cleared. |
| Drop from all-day onto a timed cell | `handleEventDragStop` | `updateReminder` with concrete start/end times. |

Non-reminder events take the parallel `updateCalendarEvent` path. Reminders rely on
**cache invalidation** (not optimistic patching) after mutation.

---

## 7) Internationalization

All user-facing strings live under the `calendar.reminder.*` namespace in
[en.json](../apps/react-app/src/messages/en.json) and
[ar.json](../apps/react-app/src/messages/ar.json). Notable keys:

- `calendar.reminder.schedule` — section heading in the edit modal ("Schedule").
- `calendar.reminder.jobLabel` / `requestLabel` — `Job #{jobNumber}` / `Request #{number}`.
- Validation keys: `start/endDateRequired`, `start/endTimeRequired`,
  `endDateAfterStart`, `endTimeAfterStart`, `detailsMax`.

RTL is honored throughout (`isRtl` from `locale`), including chevron direction and
checkbox `enableRtl`.

---

## 8) Gotchas & lessons learned

- **`job_id` is `0` for reminders.** Always resolve via `jobId || moduleId`. Never
  guard create/navigation on `jobId` alone.
- **`job_number` can be `""`.** Prefer `module_title` and use `||` for fallbacks.
- **Optimistic calendar updates must preserve `reminders`.**
  `applyOptimisticCalendarUpdate` returns `{ events, unscheduled, reminders }`;
  omitting `reminders` drops them from the cache until the next refetch.
- **Partial updates need full payloads.** Use `reminderToUpdatePayload`; do not send
  a sparse body to `PUT /reminders/{id}`.
- **All-day end-date is +1 day in Syncfusion.** Subtract 1 ms before sending.
- **Details modal data is two-phase.** Render from `CalendarReminder`, then prefer
  `view` once loaded; keep both fallbacks in derived values.
- **`activeReminder` must be resynced after edit save.** The click-time snapshot
  in `CalendarView` is merged via `handleReminderSaved` so overview/edit/details
  stay in sync without re-clicking the tile. `useUpdateReminder` also optimistically
  patches `reminders[]` in the events cache and the view query before invalidation.
- **Assignee read-after-write lag (backend).** If `PUT /reminders/{id}` returns 200
  but immediate `GET /calendar/events` or `GET /reminders/view/{id}` still returns
  old `assignees` while other fields are updated, capture a HAR and escalate to
  backend — the frontend patch above masks this for the current session but server
  reads should still be fixed.
