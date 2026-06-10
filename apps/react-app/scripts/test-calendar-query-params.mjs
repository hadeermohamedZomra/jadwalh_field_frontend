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
    if (value) sp.append("types[]", value);
  }

  for (const status of params.status ?? []) {
    if (Number.isFinite(status)) {
      sp.append("status[]", String(status));
    }
  }

  for (const userId of params.user_ids ?? []) {
    if (Number.isFinite(userId)) {
      sp.append("user_ids[]", String(userId));
    }
  }

  return sp;
}

const query = buildCalendarEventsQueryParams({
  start_date: "2026-06-01",
  end_date: "2026-06-30",
  type: ["visit", "service_request"],
  status: [5, 1, 2],
  user_ids: [1, 2],
});

assert.equal(
  query.toString(),
  "start_date=2026-06-01&end_date=2026-06-30&types%5B%5D=visit&types%5B%5D=service_request&status%5B%5D=5&status%5B%5D=1&status%5B%5D=2&user_ids%5B%5D=1&user_ids%5B%5D=2",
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
