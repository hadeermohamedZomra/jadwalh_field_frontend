import type { GetCalendarEventsParams } from "./calendar-events-service";

/** Query string: `types[]=visit&types[]=service_request&status[]=5&user_ids[]=1` */
export function buildCalendarEventsQueryParams(
  params: GetCalendarEventsParams,
): URLSearchParams {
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
