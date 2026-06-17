/** Popup shown after marking a visit complete (recurring job invoice-frequency flows). */
export const VISIT_COMPLETION_POPUP_TYPE = {
  /** After each visit — Create Invoice / Leave as Requires Invoicing. */
  VISIT_COMPLETED: 1,
  /** As needed (no reminders) — Close job → Archived. */
  FINAL_VISIT_AS_NEEDED: 2,
  /** Once when job is closed — Leave as Requires Invoicing on final visit. */
  FINAL_VISIT_ON_JOB_CLOSE: 3,
  /** Monthly on last day of month — wait for scheduled invoice option. */
  FINAL_VISIT_MONTHLY: 4,
} as const;

export type VisitCompletionPopupType =
  (typeof VISIT_COMPLETION_POPUP_TYPE)[keyof typeof VISIT_COMPLETION_POPUP_TYPE];

export const VISIT_COMPLETION_ACTION = {
  CREATE_INVOICE: 1,
  LEAVE_REQUIRES_INVOICING: 2,
  CLOSE_JOB: 3,
  DELETE_REMINDER: 4,
  SCHEDULE_NEW_VISIT: 5,
  LEAVE_ACTION_REQUIRED: 6,
  /** Monthly final visit — dismiss / wait; backend sets Action required. */
  WAIT_SCHEDULED_INVOICE: 7,
} as const;

export type VisitCompletionActionKey =
  (typeof VISIT_COMPLETION_ACTION)[keyof typeof VISIT_COMPLETION_ACTION];

export interface VisitCompletionPopupState {
  type: VisitCompletionPopupType;
  jobId: string;
  visitId: string;
  clientId?: string;
  clientName?: string;
  addressId?: string;
  /** When backend sends explicit popup actions, only those are shown. */
  actions: VisitCompletionActionKey[];
  /** Monthly frequency — label for the “wait for scheduled invoice” option. */
  scheduledInvoiceDate?: string;
}

const POPUP_TYPE_BY_KEY: Record<string, VisitCompletionPopupType> = {
  visit_completed: VISIT_COMPLETION_POPUP_TYPE.VISIT_COMPLETED,
  final_visit_completed: VISIT_COMPLETION_POPUP_TYPE.FINAL_VISIT_AS_NEEDED,
  final_visit_as_needed: VISIT_COMPLETION_POPUP_TYPE.FINAL_VISIT_AS_NEEDED,
  final_visit_requires_invoice:
    VISIT_COMPLETION_POPUP_TYPE.FINAL_VISIT_ON_JOB_CLOSE,
  final_visit_requires_invoicing:
    VISIT_COMPLETION_POPUP_TYPE.FINAL_VISIT_ON_JOB_CLOSE,
  final_visit_on_job_close: VISIT_COMPLETION_POPUP_TYPE.FINAL_VISIT_ON_JOB_CLOSE,
  final_visit_monthly: VISIT_COMPLETION_POPUP_TYPE.FINAL_VISIT_MONTHLY,
  final_visit_periodic: VISIT_COMPLETION_POPUP_TYPE.FINAL_VISIT_MONTHLY,
};

const ACTION_BY_KEY: Record<string, VisitCompletionActionKey> = {
  create_invoice: VISIT_COMPLETION_ACTION.CREATE_INVOICE,
  leave_requires_invoicing: VISIT_COMPLETION_ACTION.LEAVE_REQUIRES_INVOICING,
  close_job: VISIT_COMPLETION_ACTION.CLOSE_JOB,
  delete_reminder: VISIT_COMPLETION_ACTION.DELETE_REMINDER,
  schedule_new_visit: VISIT_COMPLETION_ACTION.SCHEDULE_NEW_VISIT,
  leave_action_required: VISIT_COMPLETION_ACTION.LEAVE_ACTION_REQUIRED,
  wait_scheduled_invoice: VISIT_COMPLETION_ACTION.WAIT_SCHEDULED_INVOICE,
  wait_for_scheduled_invoice: VISIT_COMPLETION_ACTION.WAIT_SCHEDULED_INVOICE,
};

const DEFAULT_ACTIONS_BY_POPUP: Record<
  VisitCompletionPopupType,
  VisitCompletionActionKey[]
> = {
  [VISIT_COMPLETION_POPUP_TYPE.VISIT_COMPLETED]: [
    VISIT_COMPLETION_ACTION.CREATE_INVOICE,
    VISIT_COMPLETION_ACTION.LEAVE_REQUIRES_INVOICING,
  ],
  [VISIT_COMPLETION_POPUP_TYPE.FINAL_VISIT_AS_NEEDED]: [
    VISIT_COMPLETION_ACTION.CLOSE_JOB,
    VISIT_COMPLETION_ACTION.SCHEDULE_NEW_VISIT,
    VISIT_COMPLETION_ACTION.LEAVE_ACTION_REQUIRED,
  ],
  [VISIT_COMPLETION_POPUP_TYPE.FINAL_VISIT_ON_JOB_CLOSE]: [
    VISIT_COMPLETION_ACTION.CLOSE_JOB,
    VISIT_COMPLETION_ACTION.SCHEDULE_NEW_VISIT,
    VISIT_COMPLETION_ACTION.LEAVE_REQUIRES_INVOICING,
  ],
  [VISIT_COMPLETION_POPUP_TYPE.FINAL_VISIT_MONTHLY]: [
    VISIT_COMPLETION_ACTION.CLOSE_JOB,
    VISIT_COMPLETION_ACTION.SCHEDULE_NEW_VISIT,
    VISIT_COMPLETION_ACTION.WAIT_SCHEDULED_INVOICE,
  ],
};

function unwrapResponseRecord(body: unknown): Record<string, unknown> | null {
  if (body == null || typeof body !== "object") return null;
  const root = body as Record<string, unknown>;
  const inner = root.data;
  if (inner != null && typeof inner === "object" && !Array.isArray(inner)) {
    return inner as Record<string, unknown>;
  }
  return root;
}

function readStringish(value: unknown): string {
  if (value == null) return "";
  return String(value).trim();
}

function readPopupType(raw: unknown): VisitCompletionPopupType | null {
  if (raw == null || raw === "") return null;

  if (typeof raw === "number" && Number.isFinite(raw)) {
    const n = Math.trunc(raw);
    const values = Object.values(VISIT_COMPLETION_POPUP_TYPE);
    if (values.includes(n as VisitCompletionPopupType)) {
      return n as VisitCompletionPopupType;
    }
  }

  const key = readStringish(raw).toLowerCase().replace(/\s+/g, "_");
  return POPUP_TYPE_BY_KEY[key] ?? null;
}

function readPopupTypeFromRecord(
  rec: Record<string, unknown>,
): VisitCompletionPopupType | null {
  for (const field of [
    "popup",
    "popup_type",
    "popup_key",
    "completion_popup",
    "completion_popup_type",
    "modal",
    "modal_type",
  ]) {
    const parsed = readPopupType(rec[field]);
    if (parsed != null) return parsed;
  }
  return null;
}

function readIdField(rec: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = readStringish(rec[key]);
    if (value) return value;
  }
  return "";
}

function parseActionsList(raw: unknown): VisitCompletionActionKey[] {
  if (!Array.isArray(raw)) return [];
  const parsed: VisitCompletionActionKey[] = [];
  for (const item of raw) {
    const action = resolveVisitCompletionActionKey(item);
    if (action != null && !parsed.includes(action)) {
      parsed.push(action);
    }
  }
  return parsed;
}

function readScheduledInvoiceDate(rec: Record<string, unknown>): string {
  for (const key of [
    "scheduled_invoice_date",
    "scheduledInvoiceDate",
    "invoice_reminder_date",
    "reminder_date",
    "last_day_of_month",
  ]) {
    const value = readStringish(rec[key]);
    if (value) return value;
  }
  return "";
}

/** Parses visit status PUT response for a completion popup payload. */
export function parseVisitCompletionPopup(
  body: unknown,
  fallback?: { jobId?: string; visitId?: string },
): VisitCompletionPopupState | null {
  const rec = unwrapResponseRecord(body);
  if (!rec) return null;

  const type = readPopupTypeFromRecord(rec);
  if (type == null) return null;

  const jobId =
    readIdField(rec, ["job_id", "jobId"]) || readStringish(fallback?.jobId);
  const visitId =
    readIdField(rec, ["visit_id", "visitId"]) ||
    readStringish(fallback?.visitId);

  if (!jobId || !visitId) return null;

  const clientId = readIdField(rec, ["client_id", "clientId"]);
  const clientName = readStringish(rec.client_name ?? rec.clientName);
  const addressId = readIdField(rec, ["address_id", "addressId"]);
  const scheduledInvoiceDate = readScheduledInvoiceDate(rec);

  const explicitActions = parseActionsList(
    rec.actions ?? rec.popup_actions ?? rec.available_actions,
  );
  const actions =
    explicitActions.length > 0
      ? explicitActions
      : DEFAULT_ACTIONS_BY_POPUP[type];

  return {
    type,
    jobId,
    visitId,
    actions,
    ...(clientId ? { clientId } : {}),
    ...(clientName ? { clientName } : {}),
    ...(addressId ? { addressId } : {}),
    ...(scheduledInvoiceDate ? { scheduledInvoiceDate } : {}),
  };
}

export function resolveVisitCompletionActionKey(
  raw: unknown,
): VisitCompletionActionKey | null {
  if (raw == null || raw === "") return null;

  if (typeof raw === "number" && Number.isFinite(raw)) {
    const n = Math.trunc(raw);
    const values = Object.values(VISIT_COMPLETION_ACTION);
    if (values.includes(n as VisitCompletionActionKey)) {
      return n as VisitCompletionActionKey;
    }
  }

  const key = readStringish(raw).toLowerCase().replace(/\s+/g, "_");
  return ACTION_BY_KEY[key] ?? null;
}

export function visitCompletionPopupTitleId(
  type: VisitCompletionPopupType,
): string {
  if (type === VISIT_COMPLETION_POPUP_TYPE.VISIT_COMPLETED) {
    return "jobs.visits.visitCompletedModal.title";
  }
  return "jobs.visits.finalVisitModal.title";
}

export function isDismissOnlyVisitCompletionAction(
  action: VisitCompletionActionKey,
): boolean {
  return (
    action === VISIT_COMPLETION_ACTION.LEAVE_REQUIRES_INVOICING ||
    action === VISIT_COMPLETION_ACTION.LEAVE_ACTION_REQUIRED
  );
}

/** Closing the monthly final-visit popup without a primary action → Action required. */
export function popupDismissAction(
  type: VisitCompletionPopupType,
): VisitCompletionActionKey | null {
  if (type === VISIT_COMPLETION_POPUP_TYPE.FINAL_VISIT_MONTHLY) {
    return VISIT_COMPLETION_ACTION.WAIT_SCHEDULED_INVOICE;
  }
  return null;
}

export function popupIncludesAction(
  popup: VisitCompletionPopupState,
  action: VisitCompletionActionKey,
): boolean {
  return popup.actions.includes(action);
}

export type FinalVisitThirdOptionKind =
  | "action_required"
  | "requires_invoicing"
  | "wait_scheduled_invoice";

export function resolveFinalVisitThirdOption(
  popup: VisitCompletionPopupState,
): {
  kind: FinalVisitThirdOptionKind;
  action: VisitCompletionActionKey;
} | null {
  if (popupIncludesAction(popup, VISIT_COMPLETION_ACTION.WAIT_SCHEDULED_INVOICE)) {
    return {
      kind: "wait_scheduled_invoice",
      action: VISIT_COMPLETION_ACTION.WAIT_SCHEDULED_INVOICE,
    };
  }
  if (popupIncludesAction(popup, VISIT_COMPLETION_ACTION.LEAVE_REQUIRES_INVOICING)) {
    return {
      kind: "requires_invoicing",
      action: VISIT_COMPLETION_ACTION.LEAVE_REQUIRES_INVOICING,
    };
  }
  if (popupIncludesAction(popup, VISIT_COMPLETION_ACTION.LEAVE_ACTION_REQUIRED)) {
    return {
      kind: "action_required",
      action: VISIT_COMPLETION_ACTION.LEAVE_ACTION_REQUIRED,
    };
  }
  return null;
}

/** View API: `frequency_key === 2` → after each visit is completed. */
export const JOB_FREQUENCY_PER_VISIT_KEY = 2;
/** View API: `frequency_key === 3` → as needed (no reminders). */
export const JOB_FREQUENCY_AS_NEEDED_KEY = 3;
/** View API: `frequency_key === 4` → once when job is closed. */
export const JOB_FREQUENCY_ON_JOB_CLOSE_KEY = 4;

const VISIT_COMPLETED_STATUS_ID = 5;

export function readJobViewFrequencyKey(
  jobDetailRaw?: Record<string, unknown> | null,
): number | null {
  if (!jobDetailRaw) return null;

  const visit = jobDetailRaw.visit;
  const visitRec =
    visit != null && typeof visit === "object" && !Array.isArray(visit)
      ? (visit as Record<string, unknown>)
      : null;

  for (const source of [jobDetailRaw, visitRec]) {
    if (!source) continue;
    for (const key of ["frequency_key", "frequency", "invoice_frequency"]) {
      const raw = source[key];
      if (raw == null || raw === "") continue;
      const n = Number(raw);
      if (Number.isFinite(n)) return Math.trunc(n);
    }
  }
  return null;
}

export function shouldShowPerVisitCompletedPopup(
  jobDetailRaw?: Record<string, unknown> | null,
): boolean {
  return readJobViewFrequencyKey(jobDetailRaw) === JOB_FREQUENCY_PER_VISIT_KEY;
}

export function shouldShowFinalVisitCompletedPopup(
  jobDetailRaw?: Record<string, unknown> | null,
): boolean {
  const key = readJobViewFrequencyKey(jobDetailRaw);
  return key === JOB_FREQUENCY_AS_NEEDED_KEY || key === JOB_FREQUENCY_ON_JOB_CLOSE_KEY;
}

/** True when completing the only remaining incomplete visit on the job. */
export function isLastIncompleteVisitOnJob(
  visits: ReadonlyArray<{ id?: unknown; status_key?: unknown }>,
  visitId: string,
): boolean {
  const incomplete = visits.filter((visit) => {
    const statusKey = Number(visit.status_key);
    return (
      !Number.isFinite(statusKey) ||
      statusKey !== VISIT_COMPLETED_STATUS_ID
    );
  });
  return (
    incomplete.length === 1 &&
    String(incomplete[0]?.id).trim() === String(visitId).trim()
  );
}

function readClientFieldsFromJobView(
  jobDetailRaw?: Record<string, unknown> | null,
): Pick<VisitCompletionPopupState, "clientId" | "clientName" | "addressId"> {
  if (!jobDetailRaw) return {};

  const client =
    jobDetailRaw.client != null &&
    typeof jobDetailRaw.client === "object" &&
    !Array.isArray(jobDetailRaw.client)
      ? (jobDetailRaw.client as Record<string, unknown>)
      : null;
  const address =
    jobDetailRaw.address != null &&
    typeof jobDetailRaw.address === "object" &&
    !Array.isArray(jobDetailRaw.address)
      ? (jobDetailRaw.address as Record<string, unknown>)
      : null;

  const clientId =
    readIdField(jobDetailRaw, ["client_id", "clientId"]) ||
    (client?.id != null ? String(client.id) : "");
  const clientName = [
    client?.first_name,
    client?.last_name,
    client?.company_name,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
  const addressId =
    readIdField(jobDetailRaw, ["address_id", "addressId"]) ||
    (address?.id != null ? String(address.id) : "");

  return {
    ...(clientId ? { clientId } : {}),
    ...(clientName ? { clientName } : {}),
    ...(addressId ? { addressId } : {}),
  };
}

/** Builds the “Visit completed” popup when job view has per-visit invoice frequency. */
export function buildPerVisitCompletedPopup(
  context: { jobId: string; visitId: string },
  jobDetailRaw?: Record<string, unknown> | null,
): VisitCompletionPopupState {
  return {
    type: VISIT_COMPLETION_POPUP_TYPE.VISIT_COMPLETED,
    jobId: context.jobId,
    visitId: context.visitId,
    actions:
      DEFAULT_ACTIONS_BY_POPUP[VISIT_COMPLETION_POPUP_TYPE.VISIT_COMPLETED],
    ...readClientFieldsFromJobView(jobDetailRaw),
  };
}

/** Original final-visit modal: Close Job, Schedule new visit, Leave as Action Required. */
export function buildFinalVisitCompletedPopup(
  context: { jobId: string; visitId: string },
  jobDetailRaw?: Record<string, unknown> | null,
): VisitCompletionPopupState {
  return {
    type: VISIT_COMPLETION_POPUP_TYPE.FINAL_VISIT_AS_NEEDED,
    jobId: context.jobId,
    visitId: context.visitId,
    actions:
      DEFAULT_ACTIONS_BY_POPUP[VISIT_COMPLETION_POPUP_TYPE.FINAL_VISIT_AS_NEEDED],
    ...readClientFieldsFromJobView(jobDetailRaw),
  };
}

export interface ResolveVisitCompletionPopupOptions {
  isFinalVisit?: boolean;
}

/**
 * Show popup based on job view `frequency_key` only (no visit-status response parsing):
 * - `2` → Visit completed (every completion)
 * - `3` / `4` + final visit → Final visit completed
 */
export function resolveVisitCompletionPopupAfterComplete(
  context: { jobId: string; visitId: string },
  jobDetailRaw?: Record<string, unknown> | null,
  options?: ResolveVisitCompletionPopupOptions,
): VisitCompletionPopupState | null {
  if (
    options?.isFinalVisit &&
    shouldShowFinalVisitCompletedPopup(jobDetailRaw)
  ) {
    return buildFinalVisitCompletedPopup(context, jobDetailRaw);
  }

  if (shouldShowPerVisitCompletedPopup(jobDetailRaw)) {
    return buildPerVisitCompletedPopup(context, jobDetailRaw);
  }

  return null;
}
