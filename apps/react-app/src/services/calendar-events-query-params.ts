import type { GetCalendarEventsParams } from "./calendar-events-service";

/** Query string: `type[]=visit&type[]=service_request&status[]=5&users[]=1` */
export function buildCalendarEventsQueryParams(
  params: GetCalendarEventsParams,
): URLSearchParams {
  const sp = new URLSearchParams();
  sp.set("start_date", params.start_date);
  sp.set("end_date", params.end_date);

  for (const type of params.type ?? []) {
    const value = String(type).trim();
    if (value) sp.append("type[]", value);
  }

  for (const status of params.status ?? []) {
    if (Number.isFinite(status)) {
      sp.append("status[]", String(status));
    }
  }

  for (const userId of params.users ?? []) {
    if (Number.isFinite(userId)) {
      sp.append("users[]", String(userId));
    }
  }

  return sp;
}
