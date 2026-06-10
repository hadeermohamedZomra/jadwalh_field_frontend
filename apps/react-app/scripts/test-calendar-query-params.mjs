import assert from "node:assert/strict";

/**
 * Mirrors buildCalendarEventsQueryParams so this script can run without a TS runner.
 * Keep in sync with src/services/calendar-events-query-params.ts.
 */
function buildCalendarEventsQueryParams(params) {
  const sp = new URLSearchParams();
  sp.set("start_date", params.start_date);
  sp.set("end_date", params.end_date);

  for (const type of params.type ?? []) {
    const value = String(type).trim();
    if (value) sp.append("type[]", value);
  }

  for (const status of params.status ?? []) {
    const value = String(status).trim();
    if (value) sp.append("status[]", value);
  }

  for (const userId of params.users ?? []) {
    if (Number.isFinite(userId)) {
      sp.append("users[]", String(userId));
    }
  }

  return sp;
}

const query = buildCalendarEventsQueryParams({
  start_date: "2026-06-01",
  end_date: "2026-06-30",
  type: ["visit", "service_request"],
  status: ["completed", "overdue", "today"],
  users: [1, 2],
});

assert.equal(
  query.toString(),
  "start_date=2026-06-01&end_date=2026-06-30&type%5B%5D=visit&type%5B%5D=service_request&status%5B%5D=completed&status%5B%5D=overdue&status%5B%5D=today&users%5B%5D=1&users%5B%5D=2",
);

const dateOnly = buildCalendarEventsQueryParams({
  start_date: "2026-06-01",
  end_date: "2026-06-30",
});

assert.equal(
  dateOnly.toString(),
  "start_date=2026-06-01&end_date=2026-06-30",
);

console.log("calendar-events query params: ok");
