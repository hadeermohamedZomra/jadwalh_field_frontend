import type { ScheduleView } from "./schedule-view";
import type { ScheduleVisit } from "../types";
import { isInvoiceReminderVisit } from "../types";
import { hasEventSubject } from "./calendar-events-mapper";

export const INVOICE_REMINDER_EVENT_CLASS = "calendar-event-invoice-reminder";
export const INVOICE_REMINDER_MONTH_CLASS = "calendar-month-invoice-reminder";
export const INVOICE_REMINDER_COMPLETED_CLASS = "calendar-invoice-reminder-completed";

export const COMPLETED_EVENT_BADGE_CLASS = "calendar-event-completed-badge";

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

function resolveAppointmentElement(element: HTMLElement): HTMLElement {
  return (
    (element.classList.contains("e-appointment") ? element : null) ??
    element.querySelector(".e-appointment") ??
    element
  ) as HTMLElement;
}

/** Outer appointment element — badge must not sit inside filtered/muted subtrees. */
export function resolveCompletedBadgeHost(
  element: HTMLElement,
  _renderedView: ScheduleView,
): HTMLElement {
  return resolveAppointmentElement(element);
}

function createCompletedBadgeElement(): HTMLSpanElement {
  const badge = document.createElement("span");
  badge.className = COMPLETED_EVENT_BADGE_CLASS;
  badge.setAttribute("aria-hidden", "true");
  badge.setAttribute("title", "Completed");
  badge.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="8" cy="8" r="7.25" fill="#16A34A" stroke="#FFFFFF" stroke-width="1.25"/><path d="M5 8.15 7.1 10.25 11.05 6.3" fill="none" stroke="#FFFFFF" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  return badge;
}

/** Adds or removes the completed checkmark badge (grey-out mode only). */
export function syncCompletedEventBadge(
  element: HTMLElement,
  renderedView: ScheduleView,
  showBadge: boolean,
): void {
  const host = resolveCompletedBadgeHost(element, renderedView);
  const existing = host.querySelector(`.${COMPLETED_EVENT_BADGE_CLASS}`);

  if (!showBadge) {
    existing?.remove();
    return;
  }

  if (existing) return;

  host.append(createCompletedBadgeElement());
}

/** Re-applies badge after Syncfusion/month render passes that replace appointment DOM. */
export function scheduleCompletedEventBadgeSync(
  element: HTMLElement,
  renderedView: ScheduleView,
  showBadge: boolean,
): void {
  const run = () => syncCompletedEventBadge(element, renderedView, showBadge);

  run();
  window.requestAnimationFrame(run);
  window.setTimeout(run, 0);
  window.setTimeout(run, 50);
  window.setTimeout(run, 150);
  window.setTimeout(run, 300);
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

  const time = document.createElement("div");
  time.className = "calendar-month-appointment__line";
  const timeLabel = formatAppointmentTime(visit.StartTime);
  time.textContent = formatEventCardSecondaryLine(timeLabel, visit.RequesterName);

  if (hasEventSubject(visit.Subject)) {
    const title = document.createElement("div");
    title.className = "calendar-month-appointment__line";
    title.textContent = visit.Subject.trim();
    content.append(title);
  }

  content.append(time);

  details.append(content);
}

export function scheduleMonthViewAppointmentRender(
  element: HTMLElement,
  visit: ScheduleVisit,
  formatAppointmentTime: (date: Date) => string,
) {
  if (isInvoiceReminderVisit(visit)) {
    scheduleMonthViewInvoiceReminderRender(element, visit);
    return;
  }

  renderMonthViewAppointment(element, visit, formatAppointmentTime);

  window.requestAnimationFrame(() => {
    renderMonthViewAppointment(element, visit, formatAppointmentTime);
  });

  window.setTimeout(() => {
    renderMonthViewAppointment(element, visit, formatAppointmentTime);
  }, 0);
}

function renderMonthViewInvoiceReminder(
  element: HTMLElement,
  visit: ScheduleVisit,
) {
  element.classList.add("calendar-month-appointment", INVOICE_REMINDER_MONTH_CLASS);

  let details = element.querySelector(".e-appointment-details");
  if (!details) {
    details = document.createElement("div");
    details.className = "e-appointment-details";
    element.replaceChildren(details);
  }

  details.replaceChildren();

  const content = document.createElement("div");
  content.className = "calendar-month-appointment__content calendar-month-invoice-reminder__content";

  const title = document.createElement("div");
  title.className = "calendar-month-appointment__line";
  const jobNumber = visit.Reminder?.jobNumber;
  title.textContent = hasEventSubject(visit.Subject)
    ? visit.Subject.trim()
    : jobNumber
      ? `Invoice #${jobNumber}`
      : "Invoice reminder";

  const subtitle = document.createElement("div");
  subtitle.className = "calendar-month-appointment__line";
  subtitle.textContent = visit.RequesterName?.trim() ?? "";

  content.append(title, subtitle);
  details.append(content);
}

export function scheduleMonthViewInvoiceReminderRender(
  element: HTMLElement,
  visit: ScheduleVisit,
) {
  renderMonthViewInvoiceReminder(element, visit);

  window.requestAnimationFrame(() => {
    renderMonthViewInvoiceReminder(element, visit);
  });

  window.setTimeout(() => {
    renderMonthViewInvoiceReminder(element, visit);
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
    const displaySubject = hasEventSubject(visit.Subject)
      ? visit.Subject.trim()
      : "";
    subjectElement.textContent = displaySubject;
    (subjectElement as HTMLElement).style.display = displaySubject ? "" : "none";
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
  if (isInvoiceReminderVisit(visit)) {
    scheduleWeekDayViewInvoiceReminderRender(element, visit);
    return;
  }

  renderWeekDayViewAppointment(element, visit, formatAppointmentTime);

  window.requestAnimationFrame(() => {
    renderWeekDayViewAppointment(element, visit, formatAppointmentTime);
  });

  window.setTimeout(() => {
    renderWeekDayViewAppointment(element, visit, formatAppointmentTime);
  }, 0);
}

function renderWeekDayViewInvoiceReminder(
  element: HTMLElement,
  visit: ScheduleVisit,
) {
  element.classList.add(INVOICE_REMINDER_EVENT_CLASS);

  const subjectElement = element.querySelector(".e-subject");
  const timeElement = element.querySelector(".e-time");
  const jobNumber = visit.Reminder?.jobNumber;
  const displaySubject = hasEventSubject(visit.Subject)
    ? visit.Subject.trim()
    : jobNumber
      ? `Invoice #${jobNumber}`
      : "Invoice reminder";

  if (subjectElement) {
    subjectElement.textContent = displaySubject;
    (subjectElement as HTMLElement).style.display = displaySubject ? "" : "none";
  }

  if (timeElement) {
    timeElement.textContent = visit.RequesterName?.trim() ?? "";
  }
}

export function scheduleWeekDayViewInvoiceReminderRender(
  element: HTMLElement,
  visit: ScheduleVisit,
) {
  renderWeekDayViewInvoiceReminder(element, visit);

  window.requestAnimationFrame(() => {
    renderWeekDayViewInvoiceReminder(element, visit);
  });

  window.setTimeout(() => {
    renderWeekDayViewInvoiceReminder(element, visit);
  }, 0);
}
