import type { ScheduleView } from "./schedule-view";
import type { ScheduleVisit } from "../types";

export function formatEventCardSecondaryLine(
  formattedStartTime: string,
  requesterName?: string,
): string {
  const clientName = requesterName?.trim();
  return clientName ? `${formattedStartTime} - ${clientName}` : formattedStartTime;
}

function removePresetEventColorClasses(element: HTMLElement): void {
  element.classList.forEach((className) => {
    if (className.startsWith("calendar-event-color-") && className !== "calendar-event-color-custom") {
      element.classList.remove(className);
    }
  });
}

export function clearEventColorClasses(element: HTMLElement): void {
  removePresetEventColorClasses(element);
  element.classList.remove("calendar-event-color-custom");
}

export function resolveEventColorTarget(
  element: HTMLElement,
  renderedView: ScheduleView,
): HTMLElement {
  if (renderedView === "Month") {
    return (
      element.querySelector(".e-appointment-details") ??
      element
    ) as HTMLElement;
  }

  if (renderedView === "List") {
    return (
      (element.classList.contains("e-appointment") ? element : null) ??
      element.querySelector(".e-appointment") ??
      element
    ) as HTMLElement;
  }

  return element;
}

export function renderMonthViewAppointment(
  element: HTMLElement,
  visit: ScheduleVisit,
  formatAppointmentTime: (date: Date) => string,
) {
  element.classList.add("calendar-month-appointment");

  let details = element.querySelector(".e-appointment-details");
  if (!details) {
    details = document.createElement("div");
    details.className = "e-appointment-details";
    element.replaceChildren(details);
  }

  details.replaceChildren();

  const content = document.createElement("div");
  content.className = "calendar-month-appointment__content";

  const title = document.createElement("div");
  title.className = "calendar-month-appointment__line";
  title.textContent = visit.Subject;

  const time = document.createElement("div");
  time.className = "calendar-month-appointment__line";
  const timeLabel = formatAppointmentTime(visit.StartTime);
  time.textContent = formatEventCardSecondaryLine(timeLabel, visit.RequesterName);

  content.append(title, time);

  details.append(content);
}

export function scheduleMonthViewAppointmentRender(
  element: HTMLElement,
  visit: ScheduleVisit,
  formatAppointmentTime: (date: Date) => string,
) {
  renderMonthViewAppointment(element, visit, formatAppointmentTime);

  window.requestAnimationFrame(() => {
    renderMonthViewAppointment(element, visit, formatAppointmentTime);
  });

  window.setTimeout(() => {
    renderMonthViewAppointment(element, visit, formatAppointmentTime);
  }, 0);
}

export function renderWeekDayViewAppointment(
  element: HTMLElement,
  visit: ScheduleVisit,
  formatAppointmentTime: (date: Date) => string,
) {
  const subjectElement = element.querySelector(".e-subject");
  const timeElement = element.querySelector(".e-time");

  if (subjectElement) {
    subjectElement.textContent = visit.Subject;
  }

  if (!timeElement) return;

  const timeLabel = formatAppointmentTime(visit.StartTime);
  timeElement.textContent = formatEventCardSecondaryLine(timeLabel, visit.RequesterName);
}

export function scheduleWeekDayViewAppointmentRender(
  element: HTMLElement,
  visit: ScheduleVisit,
  formatAppointmentTime: (date: Date) => string,
) {
  renderWeekDayViewAppointment(element, visit, formatAppointmentTime);

  window.requestAnimationFrame(() => {
    renderWeekDayViewAppointment(element, visit, formatAppointmentTime);
  });

  window.setTimeout(() => {
    renderWeekDayViewAppointment(element, visit, formatAppointmentTime);
  }, 0);
}
