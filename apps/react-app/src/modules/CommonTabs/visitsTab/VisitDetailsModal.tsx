import { useEffect, useMemo, useState, useCallback } from "react";
import { useIntl } from "react-intl";
import { useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import {
  DeleteConfirmationModal,
  DropdownMenu,
  Modal,
  SyncfusionButton,
} from "@jadwalh-field/ui";
import { toast } from "react-toastify";
import {
  HiOutlineCalendarDays,
  HiOutlineEllipsisHorizontal,
  HiOutlinePencilSquare,
  HiOutlineTrash,
} from "react-icons/hi2";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { getProfileData } from "@/store/profile.slice";
import type { Note } from "@/modules/requests/components/note/types";
import type { NoteApi } from "@/services/types";
import {
  mapNoteApiToNote,
  useServiceRequestView,
  useUpdateCompleteAssessment,
  useUpdateRequestStatus,
} from "@/services/request-service";
import { ServiceRequestStatusEnum } from "@/modules/requests/service-request-status";
import { AssessmentCompletedModal } from "@/modules/requests/components/details/AssessmentCompletedModal";
import type { ServiceRequestViewApi } from "@/services/types";
import {
  VISIT_COMPLETED_STATUS_ID,
  useDeleteVisit,
  useGetVisit,
  useUpdateVisitStatus,
} from "@/services/jobs-service";
import { isJobClosedFromDetail } from "@/modules/jobs/components/detail/jobDetailHeaderActions";
import { isLastIncompleteVisitOnJob } from "./visitCompletionPopup";
import { formatDateWithRegionalPattern } from "@/utils/date";
import { formatTimeFromProfile } from "./visitListUtils";
import { TEAM_REMINDER_OPTIONS } from "@/modules/requests/components/addRequest/constants";
import type { VisitRow } from "./types";
import { VisitDetailsNotesTab } from "./VisitDetailsNotesTab";

dayjs.extend(customParseFormat);

function asRecord(v: unknown): Record<string, unknown> | null {
  if (v && typeof v === "object" && !Array.isArray(v)) {
    return v as Record<string, unknown>;
  }
  return null;
}

function pickString(v: unknown): string {
  return v == null ? "" : String(v).trim();
}

function formatVisitDateTimeLine(
  raw: Record<string, unknown>,
  opts: {
    locale: "en" | "ar";
    dateFormatPattern?: string;
    timeFormat?: string;
    unscheduledLabel: string;
  },
): string {
  const startDate = pickString(raw.start_date);
  const endDate = pickString(raw.end_date);
  const startTime = pickString(raw.start_time);
  const endTime = pickString(raw.end_time);
  const scheduleLater = Boolean(raw.is_schedule_later);
  const anyTime = Boolean(raw.is_any_time);

  if (!startDate && !endDate) {
    return opts.unscheduledLabel;
  }
  if (scheduleLater) {
    return opts.unscheduledLabel;
  }

  const parse = (s: string) => {
    const d = dayjs(s, ["DD/MM/YYYY", "YYYY-MM-DD", "MM/DD/YYYY"], true);
    return d.isValid() ? d : null;
  };

  const d = parse(startDate) ?? parse(endDate);
  if (!d) {
    return startDate || endDate || opts.unscheduledLabel;
  }

  const dateStr = formatDateWithRegionalPattern(
    d.toDate(),
    opts.dateFormatPattern,
    opts.locale,
  );

  if (anyTime || (!startTime && !endTime)) {
    return dateStr;
  }

  const st = formatTimeFromProfile(startTime, opts.timeFormat);
  const et = formatTimeFromProfile(endTime, opts.timeFormat);
  if (st && et) return `${dateStr}: ${st} – ${et}`;
  if (st) return `${dateStr}: ${st}`;
  return dateStr;
}

function buildClientDisplayName(
  client: Record<string, unknown> | null,
): string {
  if (!client) return "";
  const titleKey = Number(client.title_key);
  const titleVal = pickString(client.title_value);
  const first = pickString(client.first_name);
  const last = pickString(client.last_name);
  const parts: string[] = [];
  if (Number.isFinite(titleKey) && titleKey !== 0 && titleVal) {
    parts.push(titleVal);
  }
  if (first) parts.push(first);
  if (last) parts.push(last);
  return parts.join(" ");
}

function buildAddressLines(address: Record<string, unknown> | null): {
  titleLine: string;
  bodyLine: string;
} {
  if (!address) return { titleLine: "", bodyLine: "" };
  const title = pickString(address.title);
  const street = pickString(address.street);
  const city = pickString(address.city);
  const province = pickString(address.province);
  const bodyParts = [street, city, province].filter(Boolean);
  return {
    titleLine: title,
    bodyLine: bodyParts.join(", "),
  };
}

function buildVisitDisplayTitle(
  data: Record<string, unknown> | null,
  job: Record<string, unknown> | null,
): string {
  if (!data) return "";
  const explicitVisitTitle = pickString(data.visit_title ?? data.visitTitle);
  if (explicitVisitTitle) return explicitVisitTitle;

  const title = pickString(data.title);
  const jobTitle = pickString(job?.title);
  return title && title !== jobTitle ? title : "";
}

function formatContactName(c: Record<string, unknown>): string {
  const tv = pickString(c.title_value);
  const first = pickString(c.first_name);
  const last = pickString(c.last_name);
  const parts = [tv, first, last].filter(Boolean);
  return parts.join(" ");
}

function formatContactPhone(c: Record<string, unknown>): string {
  const code = pickString(c.phone_country_code).replace(/^\+/, "");
  const num = pickString(c.phone_national_number);
  if (!code && !num) return "";
  if (!code) return num;
  return `+${code}${num}`;
}

const AVATAR_COLORS = [
  "#5B4CF5",
  "#0EA5E9",
  "#10B981",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#EC4899",
  "#14B8A6",
];

function avatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

function userDisplayName(user: Record<string, unknown>): string {
  const name = pickString(user.name ?? user.full_name);
  if (name) return name;
  return [pickString(user.first_name), pickString(user.last_name)]
    .filter(Boolean)
    .join(" ");
}

function VisitTeamAvatar({
  name,
  imageUrl,
}: {
  name: string;
  imageUrl?: string;
}) {
  const className =
    "h-7 w-7 shrink-0 rounded-full border border-[#E5E7EB] object-cover";

  if (imageUrl) {
    return <img src={imageUrl} alt="" aria-hidden className={className} />;
  }

  return (
    <span
      className={`${className} inline-flex items-center justify-center text-xs font-semibold text-white`}
      style={{ backgroundColor: avatarColor(name) }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}

function SkeletonBlock({
  className,
  rounded = "rounded-md",
}: {
  className: string;
  rounded?: string;
}) {
  return (
    <div
      aria-hidden
      className={`animate-pulse bg-[#E8EBF0] ${rounded} ${className}`}
    />
  );
}

function VisitDetailsModalSkeleton() {
  return (
    <div className="flex h-full min-h-0 flex-col gap-4 pb-2">
      <div className="flex shrink-0 flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 flex-1 space-y-3">
          <SkeletonBlock className="h-6 w-40 max-w-[70%]" />
          <div className="space-y-2">
            <SkeletonBlock className="h-3 w-20" rounded="rounded-full" />
            <SkeletonBlock className="h-4 w-32 max-w-[75%]" />
          </div>
          <div className="space-y-2">
            <SkeletonBlock className="h-3 w-16" rounded="rounded-full" />
            <SkeletonBlock className="h-4 w-full max-w-[18rem]" />
            <SkeletonBlock className="h-4 w-5/6 max-w-[22rem]" />
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-3 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-3">
          <SkeletonBlock className="h-10 w-10 rounded-full" rounded="" />
          <div className="space-y-2">
            <SkeletonBlock className="h-3 w-24" rounded="rounded-full" />
            <SkeletonBlock className="h-4 w-36" />
          </div>
        </div>
      </div>

      <div className="flex shrink-0 flex-col gap-2 min-[361px]:flex-row">
        <SkeletonBlock className="h-[38px] flex-1 rounded-lg" rounded="" />
        <SkeletonBlock
          className="h-[38px] w-full rounded-lg min-[361px]:w-[150px] sm:w-[200px]"
          rounded=""
        />
      </div>

      <div className="shrink-0 rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-1">
        <div className="flex h-12 items-center gap-6 overflow-x-auto bg-[#F9FAFB]">
          <SkeletonBlock className="h-4 w-16" rounded="rounded-full" />
          <SkeletonBlock className="h-4 w-16" rounded="rounded-full" />
          <SkeletonBlock className="h-4 w-20" rounded="rounded-full" />
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-hidden">
        <section className="rounded-lg border-[0.5px] border-[#3C3C434A] bg-white overflow-hidden">
          <div className="border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 py-3">
            <SkeletonBlock className="h-4 w-28" />
          </div>
          <div className="space-y-2 px-4 py-3">
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-11/12" />
            <SkeletonBlock className="h-4 w-3/4" />
          </div>
        </section>

        <section className="rounded-lg border-[0.5px] border-[#3C3C434A] bg-white overflow-hidden">
          <div className="grid gap-4 bg-[#F9FAFB] px-4 py-4 sm:grid-cols-2">
            <div className="space-y-3">
              <SkeletonBlock className="h-3 w-20" rounded="rounded-full" />
              <SkeletonBlock className="h-4 w-32" />
              <SkeletonBlock className="h-4 w-24" />
            </div>
            <div className="space-y-3">
              <SkeletonBlock className="h-3 w-16" rounded="rounded-full" />
              <div className="space-y-2">
                {Array.from({ length: 2 }).map((_, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <SkeletonBlock
                      className="h-7 w-7 rounded-full"
                      rounded=""
                    />
                    <SkeletonBlock className="h-4 w-28" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export type VisitDetailsEditPayload =
  | { source?: "visit"; visitId: string; jobId: string }
  | { source: "request"; requestId: string };

export interface VisitDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** @default "visit" */
  source?: "visit" | "request";
  jobId?: string;
  visitId?: string | null;
  requestId?: string | null;
  /** Hide Mark complete / more actions (read-only visits). */
  hideActions?: boolean;
  onRequestEdit: (payload: VisitDetailsEditPayload) => void;
  /**
   * When the modal is used from client/property visit tabs, pass the list owner so status
   * updates invalidate `useGetClientVisits` / `useGetVisitsProperty` caches.
   */
  visitsListInvalidate?: { clientId: string; kind: "client" | "property" };
  isJobClosed: boolean;
  /**
   * Same `visits` as `ViewVisitsList` when opened from a job schedule tab — used to detect
   * “last incomplete visit” before completing from this modal.
   */
  jobVisitsForCompletionCheck?: VisitRow[];
  /**
   * When `false` (client/property visit lists), completion popups are not shown.
   * @default true
   */
  listJobIdIsVisitParentJob?: boolean;
  /**
   * Called when the visit status API returns a completion popup payload.
   */
  onVisitStatusCompleted?: (
    response: unknown,
    context: { jobId: string; visitId: string },
    options?: { isFinalVisit?: boolean },
  ) => void;
  /** Called after a mutation that should refresh calendar events. */
  onMutated?: () => void;
}

type DetailTab = "info" | "client" | "notes";

const DETAIL_TABS: Array<{
  id: DetailTab;
  labelId: string;
}> = [
  { id: "info", labelId: "visits.details.tab.info" },
  { id: "client", labelId: "visits.details.tab.client" },
  { id: "notes", labelId: "visits.details.tab.notes" },
];

function mapRequestAssessmentUsers(
  assessments: ServiceRequestViewApi["assessments"],
): Array<{ id: string; name: string; imageUrl?: string }> {
  if (!assessments) return [];
  const users = assessments.users;
  if (Array.isArray(users) && users.length > 0) {
    return users
      .map((uid, index) => {
        if (typeof uid === "number") {
          return {
            id: String(uid),
            name: `Team member #${uid}`,
          };
        }
        const u = uid as Record<string, unknown>;
        const fn = pickString(u.first_name);
        const ln = pickString(u.last_name);
        const fromParts = [fn, ln].filter(Boolean).join(" ").trim();
        const display =
          fromParts ||
          pickString(u.name) ||
          (u.id != null ? `Team member #${u.id}` : `Team member ${index + 1}`);
        const imageUrl = pickString(u.image_url ?? u.image);
        return {
          id: u.id != null ? String(u.id) : `member-${index}`,
          name: display,
          imageUrl: imageUrl || undefined,
        };
      })
      .filter((member) => member.name);
  }
  const ids = assessments.user_ids;
  if (!Array.isArray(ids)) return [];
  return ids
    .map((id) => String(id))
    .filter(Boolean)
    .map((id) => ({ id, name: `Team member #${id}` }));
}

export function VisitDetailsModal({
  isOpen,
  onClose,
  source = "visit",
  jobId = "",
  visitId = null,
  requestId = null,
  hideActions = false,
  onRequestEdit,
  visitsListInvalidate,
  isJobClosed,
  jobVisitsForCompletionCheck = [],
  listJobIdIsVisitParentJob = true,
  onVisitStatusCompleted,
  onMutated,
}: VisitDetailsModalProps) {
  const intl = useIntl();
  const queryClient = useQueryClient();
  const profile = useSelector(getProfileData);
  const locale = intl.locale.startsWith("ar") ? "ar" : "en";
  const dateFormatPattern = profile?.regional_settings?.date_format;
  const timeFormat = (
    profile as { regional_settings?: { time_format?: string } }
  )?.regional_settings?.time_format;

  const [tab, setTab] = useState<DetailTab>("info");
  const [pendingDelete, setPendingDelete] = useState(false);
  const [suspendVisitQuery, setSuspendVisitQuery] = useState(false);
  const [assessmentCompletedModalOpen, setAssessmentCompletedModalOpen] =
    useState(false);

  const isRequestSource = source === "request";
  const activeRequestId = requestId ?? "";
  const activeVisitId = visitId ?? "";
  const activeJobId = jobId ?? "";

  useEffect(() => {
    if (isRequestSource ? requestId : visitId) setTab("info");
  }, [isRequestSource, requestId, visitId]);

  useEffect(() => {
    if (!isOpen) setPendingDelete(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setSuspendVisitQuery(false);
      setAssessmentCompletedModalOpen(false);
    }
  }, [isOpen]);

  useEffect(() => {
    setSuspendVisitQuery(false);
  }, [jobId, visitId, requestId]);

  const visitsListScopeOptions = useMemo(() => {
    if (!visitsListInvalidate) return {};
    return {
      visitsListClientId: visitsListInvalidate.clientId,
      visitsListKind: visitsListInvalidate.kind,
      deleteModuleName:
        visitsListInvalidate.kind === "property" ? "property" : "client",
    } as const;
  }, [visitsListInvalidate]);

  const updateVisitStatus = useUpdateVisitStatus(activeJobId, {
    visitsListClientId: visitsListScopeOptions.visitsListClientId,
    visitsListKind: visitsListScopeOptions.visitsListKind,
  });
  const deleteVisit = useDeleteVisit(activeJobId, {
    visitsListClientId: visitsListScopeOptions.visitsListClientId,
    moduleName: visitsListScopeOptions.deleteModuleName,
  });
  const updateCompleteAssessment = useUpdateCompleteAssessment();
  const updateRequestStatus = useUpdateRequestStatus();

  const invalidateRequestQueries = useCallback(() => {
    if (!activeRequestId) return;
    queryClient.invalidateQueries({
      queryKey: ["service-requests", "view", activeRequestId],
    });
    queryClient.invalidateQueries({
      queryKey: ["service-request-show", activeRequestId],
    });
    queryClient.invalidateQueries({
      queryKey: ["service-request-details", activeRequestId],
    });
  }, [activeRequestId, queryClient]);

  const handleRequestStatusActionSuccess = useCallback(() => {
    invalidateRequestQueries();
    onMutated?.();
    onClose();
    toast.success(intl.formatMessage({ id: "changedSuccessfully" }));
  }, [invalidateRequestQueries, onMutated, onClose, intl]);

  const visitQuery = useGetVisit(activeJobId, activeVisitId, {
    enabled: Boolean(
      !isRequestSource &&
        isOpen &&
        activeJobId &&
        activeVisitId &&
        !suspendVisitQuery,
    ),
  });

  const requestQuery = useServiceRequestView(
    isRequestSource && isOpen && activeRequestId ? activeRequestId : undefined,
  );

  const raw = isRequestSource ? requestQuery.data : visitQuery.data;
  const isPending = isRequestSource
    ? requestQuery.isPending || requestQuery.isFetching
    : visitQuery.isPending || visitQuery.isFetching;
  const isError = isRequestSource ? requestQuery.isError : visitQuery.isError;

  const requestData = isRequestSource
    ? (requestQuery.data as ServiceRequestViewApi | undefined)
    : undefined;

  const data = useMemo(() => {
    if (isRequestSource) {
      if (!requestData) return null;
      const assessments = requestData.assessments;
      return {
        id: requestData.id,
        title: requestData.title,
        instructions: assessments?.instructions ?? "",
        start_date: assessments?.start_date ?? "",
        end_date: assessments?.end_date ?? "",
        start_time: assessments?.start_time ?? "",
        end_time: assessments?.end_time ?? "",
        is_schedule_later: assessments?.is_schedule_later ?? false,
        is_any_time: assessments?.is_any_time ?? false,
        reminder_key:
          assessments?.reminder_key ?? assessments?.reminder ?? 0,
        reminder_value: assessments?.reminder_value ?? "",
        status_key: requestData.status_key,
        client: requestData.client,
        address: requestData.address,
        notes: requestData.notes,
        products: requestData.products,
        request_id: requestData.request_id,
      } as Record<string, unknown>;
    }
    return asRecord(raw);
  }, [isRequestSource, raw, requestData]);

  const client = useMemo(() => asRecord(data?.client ?? null), [data]);
  const address = useMemo(() => asRecord(data?.address ?? null), [data]);
  const job = useMemo(() => asRecord(data?.job ?? null), [data]);

  const clientName = useMemo(() => buildClientDisplayName(client), [client]);
  const { titleLine, bodyLine } = useMemo(
    () => buildAddressLines(address),
    [address],
  );

  const visitTitle = isRequestSource
    ? pickString(data?.title)
    : buildVisitDisplayTitle(data, job);
  const clientId = client?.id != null ? Number(client.id) : NaN;
  const jobNumericId = job?.id != null ? Number(job.id) : NaN;

  const visitDateLine = useMemo(() => {
    if (!data) return "";
    return formatVisitDateTimeLine(data, {
      locale,
      dateFormatPattern,
      timeFormat,
      unscheduledLabel: intl.formatMessage({ id: "jobs.visits.unscheduled" }),
    });
  }, [data, locale, dateFormatPattern, timeFormat, intl]);

  const reminderKey = data != null ? Number(data.reminder_key) : 0;
  const reminderLabel = useMemo(() => {
    const opt = TEAM_REMINDER_OPTIONS.find((o) => o.value === reminderKey);
    if (!opt) {
      return pickString(data?.reminder_value) || "—";
    }
    return intl.formatMessage({ id: opt.textKey });
  }, [reminderKey, data, intl]);

  const teamMembers = useMemo(() => {
    if (isRequestSource) {
      return mapRequestAssessmentUsers(requestData?.assessments ?? null);
    }
    const users = data?.users;
    if (!Array.isArray(users) || users.length === 0) {
      return [];
    }
    return users
      .map((u) => {
        const r = asRecord(u);
        if (!r) return null;
        const name = userDisplayName(r);
        if (!name) return null;
        const imageUrl = pickString(r.image ?? r.image_url ?? r.imageUrl);
        return {
          id: pickString(r.id) || name,
          name,
          imageUrl: imageUrl || undefined,
        };
      })
      .filter(
        (member): member is { id: string; name: string; imageUrl?: string } =>
          member != null,
      );
  }, [data, isRequestSource, requestData?.assessments]);

  const instructions = data ? pickString(data.instructions) : "";

  const notes = useMemo((): Note[] => {
    const n = data?.notes;
    if (!Array.isArray(n)) return [];
    return n.map((item) => mapNoteApiToNote(item as NoteApi));
  }, [data]);

  const contacts = useMemo(() => {
    const c = data?.contacts;
    if (!Array.isArray(c)) return [];
    return c
      .map((item) => asRecord(item))
      .filter((r): r is Record<string, unknown> => r != null);
  }, [data]);

  const primaryContactName = clientName;
  const otherContacts = contacts;

  const products = useMemo(() => {
    const p = data?.products;
    if (!Array.isArray(p)) return [];
    return p
      .map((item) => {
        const r = asRecord(item);
        if (!r) return null;
        const title = pickString(r.title ?? r.name ?? r.product_title);
        if (!title) return null;
        const qty = r.quantity ?? r.qty ?? r.unit_quantity ?? "";
        return { title, quantity: String(qty) };
      })
      .filter((x): x is { title: string; quantity: string } => x != null);
  }, [data]);

  const statusKey = data != null ? Number(data.status_key) : NaN;
  const isCompleted = isRequestSource
    ? Boolean(requestData?.is_assessment_completed)
    : statusKey === VISIT_COMPLETED_STATUS_ID;
  const visitNumericId = data?.id != null ? Number(data.id) : NaN;
  const markCompletePending = isRequestSource
    ? updateCompleteAssessment.isPending
    : updateVisitStatus.isPending;
  const completeButtonVariant = isCompleted ? "outline" : "primary";

  const jobClosedFromPayload = useMemo(() => {
    if (isRequestSource) {
      return (
        statusKey === ServiceRequestStatusEnum.Archived ||
        statusKey === ServiceRequestStatusEnum.Converted
      );
    }
    return isJobClosedFromDetail(
      job as Record<string, unknown> | undefined,
      job?.status_key != null ? Number(job.status_key) : undefined,
      job?.status_value != null ? String(job.status_value) : undefined,
    );
  }, [isRequestSource, job, statusKey]);

  const isEditDisabled = isJobClosed || jobClosedFromPayload;

  const requestHref = isRequestSource && activeRequestId
    ? `/requests/${activeRequestId}`
    : undefined;
  const requestDisplayId = isRequestSource
    ? pickString(data?.request_id) || activeRequestId
    : "";

  const openClientTab = () => {
    if (!Number.isFinite(clientId)) return;
    const u = new URL(`/clients/${clientId}`, window.location.origin);
    window.open(u.toString(), "_blank", "noopener,noreferrer");
  };

  const jobNumberLabel = job ? pickString(job.number) : "";
  const jobDisplayId =
    jobNumberLabel ||
    (Number.isFinite(jobNumericId) ? String(jobNumericId) : "—");
  const jobHref = Number.isFinite(jobNumericId)
    ? `/jobs/${jobNumericId}?tab=schedule`
    : undefined;
  const teamReminderText =
    reminderLabel && reminderLabel !== "—"
      ? `${intl.formatMessage({
          id: "requests.details.schedule.teamReminderPrefix",
        })} ${reminderLabel}`
      : "";

  return (
    <>
      <Modal
        isOpen={
          isOpen &&
          Boolean(isRequestSource ? activeRequestId : activeVisitId)
        }
        onClose={onClose}
        title={intl.formatMessage({ id: "visits.details.title" })}
        maxWidth="564px"
        className="visit-details-modal"
        contentClassName="flex h-[min(70vh,640px)] min-h-0 flex-col overflow-hidden px-1"
      >
        {isPending ? (
          <VisitDetailsModalSkeleton />
        ) : isError ? (
          <p className="text-sm text-red-600 py-4">
            {intl.formatMessage({ id: "jobs.visits.loadVisitError" })}
          </p>
        ) : !data || !Number.isFinite(visitNumericId) ? (
          <p className="text-sm text-[#6B7280] py-4">
            {intl.formatMessage({ id: "visits.details.notFound" })}
          </p>
        ) : (
          <div className="flex h-full min-h-0 flex-col gap-4 pb-2">
            <div className="flex shrink-0 flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="min-w-0 flex-1 space-y-2">
                <h3 className="text-base font-semibold text-[var(--color-text-primary)]">
                  {visitTitle}
                </h3>
                <div>
                  <p className="text-xs font-medium text-[#6B7280]">
                    {intl.formatMessage({ id: "visits.details.clientName" })}
                  </p>
                  <p className="text-sm text-[#111827]">{clientName || "—"}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-[#6B7280]">
                    {intl.formatMessage({ id: "visits.details.address" })}
                  </p>
                  {titleLine ? (
                    <p className="text-sm text-[#111827]">{titleLine}</p>
                  ) : null}
                  {bodyLine ? (
                    <p className="text-sm text-[#111827]">{bodyLine}</p>
                  ) : !titleLine ? (
                    <p className="text-sm text-[#9CA3AF]">—</p>
                  ) : null}
                </div>
              </div>
              <div className="flex shrink-0 flex-col gap-2 md:items-end md:text-end">
                <div className="flex items-center gap-2 text-sm leading-5 text-[#111827]">
                  <HiOutlineCalendarDays
                    className="h-5 w-5 shrink-0 text-[#0D2B46]"
                    aria-hidden
                  />
                  <p className="m-0 leading-5">{visitDateLine}</p>
                </div>
              </div>
            </div>

            {!hideActions ? (
              <div className="flex shrink-0 flex-col gap-2 min-[361px]:flex-row min-[361px]:items-center">
                <SyncfusionButton
                  type="button"
                  variant={completeButtonVariant}
                  fullWidth
                  className="min-w-0 flex-1"
                  style={{ minWidth: 0 }}
                  disabled={
                    markCompletePending ||
                    (isRequestSource
                      ? !activeRequestId
                      : !activeVisitId || !activeJobId)
                  }
                  onClick={() => {
                    if (isRequestSource) {
                      if (!activeRequestId) return;
                      if (!isCompleted) {
                        updateCompleteAssessment.mutate(
                          {
                            requestId: activeRequestId,
                            isChecked: true,
                          },
                          {
                            onSuccess: () => {
                              invalidateRequestQueries();
                              if (
                                statusKey !== ServiceRequestStatusEnum.Converted
                              ) {
                                setAssessmentCompletedModalOpen(true);
                              }
                              onMutated?.();
                            },
                          },
                        );
                      } else if (!isEditDisabled) {
                        updateCompleteAssessment.mutate(
                          {
                            requestId: activeRequestId,
                            isChecked: false,
                          },
                          {
                            onSuccess: () => {
                              invalidateRequestQueries();
                              onMutated?.();
                              toast.success(
                                intl.formatMessage({
                                  id: "jobs.visits.toastIncomplete",
                                }),
                              );
                            },
                          },
                        );
                      } else {
                        toast.error(
                          intl.formatMessage({
                            id: "jobs.visits.jobClosedError",
                          }),
                        );
                      }
                      return;
                    }
                    if (!activeVisitId || !activeJobId) return;
                    if (!isCompleted) {
                      updateVisitStatus.mutate(
                        {
                          visitId: activeVisitId,
                          jobId: activeJobId,
                          status: VISIT_COMPLETED_STATUS_ID,
                        },
                        {
                          onSuccess: (response) => {
                            toast.success(
                              intl.formatMessage({
                                id: "jobs.visits.toastCompleted",
                              }),
                            );
                            if (
                              listJobIdIsVisitParentJob &&
                              onVisitStatusCompleted
                            ) {
                              onVisitStatusCompleted(
                                response,
                                {
                                  jobId: activeJobId,
                                  visitId: activeVisitId,
                                },
                                {
                                  isFinalVisit: isLastIncompleteVisitOnJob(
                                    jobVisitsForCompletionCheck,
                                    activeVisitId,
                                  ),
                                },
                              );
                            } else {
                              onClose();
                            }
                            onMutated?.();
                          },
                        },
                      );
                    } else if (!isEditDisabled) {
                      updateVisitStatus.mutate(
                        {
                          visitId: activeVisitId,
                          jobId: activeJobId,
                          status: undefined,
                        },
                        {
                          onSuccess: () => {
                            toast.success(
                              intl.formatMessage({
                                id: "jobs.visits.toastIncomplete",
                              }),
                            );
                            onClose();
                            onMutated?.();
                          },
                        },
                      );
                    } else {
                      toast.error(
                        intl.formatMessage({
                          id: "jobs.visits.jobClosedError",
                        }),
                      );
                    }
                  }}
                >
                  <span className="inline-flex items-center justify-center gap-2">
                    {markCompletePending ? (
                      <span
                        className="inline-block h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
                        aria-hidden
                      />
                    ) : null}
                    <span className="block truncate">
                      {isCompleted
                        ? intl.formatMessage({
                            id: isRequestSource
                              ? "requests.details.schedule.uncompleteAssessment"
                              : "visits.details.markIncomplete",
                          })
                        : markCompletePending
                          ? intl.formatMessage({ id: "loading" })
                          : intl.formatMessage({
                              id: isRequestSource
                                ? "requests.details.schedule.completeAssessment"
                                : "visits.details.markComplete",
                            })}
                    </span>
                  </span>
                </SyncfusionButton>
                <div className="w-full shrink-0 min-[361px]:w-[150px] sm:w-[200px]">
                  <DropdownMenu
                    isRTL={locale === "ar"}
                    width={220}
                    matchTriggerWidth
                    trigger={
                      <button
                        type="button"
                        aria-label={intl.formatMessage({
                          id: "visits.details.moreActions",
                        })}
                        title={intl.formatMessage({
                          id: "visits.details.moreActions",
                        })}
                        className="inline-flex h-[38px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm font-medium text-[#111827] shadow-sm hover:bg-gray-50"
                      >
                        <HiOutlineEllipsisHorizontal className="h-5 w-5 shrink-0" />
                        <span className="truncate">
                          {intl.formatMessage({
                            id: "visits.details.moreActions",
                          })}
                        </span>
                      </button>
                    }
                  >
                    {(close) => (
                      <>
                        <button
                          type="button"
                          className="flex w-full items-center gap-2 px-4 py-2.5 text-start text-sm text-[#374151] hover:bg-gray-50"
                          onClick={() => {
                            close();
                            if (isRequestSource) {
                              if (!activeRequestId) return;
                              if (isEditDisabled) {
                                toast.error(
                                  intl.formatMessage({
                                    id: "jobs.visits.jobClosedError",
                                  }),
                                );
                                return;
                              }
                              onClose();
                              onRequestEdit({
                                source: "request",
                                requestId: activeRequestId,
                              });
                              return;
                            }
                            if (activeVisitId && activeJobId) {
                              if (!isEditDisabled) {
                                onClose();
                                onRequestEdit({
                                  visitId: activeVisitId,
                                  jobId: activeJobId,
                                });
                              } else {
                                toast.error(
                                  intl.formatMessage({
                                    id: "jobs.visits.jobClosedError",
                                  }),
                                );
                              }
                            }
                          }}
                        >
                          <HiOutlinePencilSquare className="h-4 w-4 shrink-0" />
                          {intl.formatMessage({ id: "jobs.visits.editVisit" })}
                        </button>
                        {!isRequestSource ? (
                          <button
                            type="button"
                            className="flex w-full items-center gap-2 px-4 py-2.5 text-start text-sm text-red-600 hover:bg-red-50"
                            onClick={() => {
                              close();
                              setPendingDelete(true);
                            }}
                          >
                            <HiOutlineTrash className="h-4 w-4 shrink-0" />
                            {intl.formatMessage({
                              id: "jobs.visits.deleteVisit",
                            })}
                          </button>
                        ) : null}
                      </>
                    )}
                  </DropdownMenu>
                </div>
              </div>
            ) : null}

            <div className="shrink-0 rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)]">
              <div
                role="tablist"
                aria-label={intl.formatMessage({ id: "visits.details.title" })}
                className="flex h-12 min-w-0 items-stretch gap-6 overflow-x-auto bg-[#F9FAFB]"
              >
                {DETAIL_TABS.map(({ id, labelId }, index) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    id={`visit-details-tab-${id}`}
                    aria-controls={`visit-details-panel-${id}`}
                    aria-selected={tab === id}
                    data-tab-index={index}
                    className={`shrink-0 -mb-px inline-flex h-full items-center whitespace-nowrap border-b-2 bg-transparent px-0 text-sm font-medium transition-colors ${
                      tab === id
                        ? "border-b-[#4F46E5] text-[#4F46E5]"
                        : "border-b-transparent text-muted hover:text-[#111827]"
                    }`}
                    onClick={(event) => {
                      event.stopPropagation();
                      setTab(id);
                    }}
                  >
                    <span className="inline-flex items-center gap-2">
                      {intl.formatMessage({ id: labelId })}
                      {id === "notes" ? (
                        <span className="rounded-full bg-[#E5E7EB] px-2 py-0.5 text-xs font-semibold text-[#374151]">
                          {notes.length}
                        </span>
                      ) : null}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              <div className={tab === "info" ? "block" : "hidden"}>
                <div
                  id="visit-details-panel-info"
                  role="tabpanel"
                  aria-labelledby="visit-details-tab-info"
                  aria-hidden={tab !== "info"}
                  className="flex flex-col gap-4"
                >
                  <section className="rounded-lg border-[0.5px] border-[#3C3C434A] bg-white">
                    <div className="rounded-t-lg border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 py-3">
                      <h4 className="text-sm font-medium text-[var(--color-text-primary)]">
                        {intl.formatMessage({
                          id: "visits.details.instructions",
                        })}
                      </h4>
                    </div>
                    <p className="px-4 py-3 text-sm text-[#374151] whitespace-pre-wrap">
                      {instructions || "—"}
                    </p>
                  </section>

                  <section className="overflow-hidden rounded-lg border-[0.5px] border-[#3C3C434A] bg-white">
                    <div className="grid gap-4 bg-[#F9FAFB] px-4 py-4 sm:grid-cols-2">
                      <div className="flex flex-col gap-2">
                        <p className="text-xs text-[#6B7280]">
                          {isRequestSource
                            ? intl.formatMessage({ id: "requests.details.title" })
                            : intl.formatMessage({
                                id: "visits.details.jobDetails",
                              })}
                        </p>
                        <p className="text-sm font-medium text-foreground">
                          {isRequestSource
                            ? pickString(data?.title) || "—"
                            : pickString(job?.title) || "—"}
                        </p>
                        {isRequestSource && requestHref ? (
                          <a
                            href={requestHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium text-[#4F46E5] hover:underline"
                          >
                            {intl.formatMessage(
                              { id: "requests.details.requestId" },
                            )}
                            {": "}
                            {requestDisplayId}
                          </a>
                        ) : jobHref ? (
                          <a
                            href={jobHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium text-[#4F46E5] hover:underline"
                          >
                            {intl.formatMessage(
                              { id: "visits.details.jobId" },
                              { id: jobDisplayId },
                            )}
                          </a>
                        ) : (
                          <p className="text-sm text-[#6B7280]">
                            {intl.formatMessage(
                              { id: "visits.details.jobId" },
                              {
                                id: isRequestSource
                                  ? requestDisplayId
                                  : jobDisplayId,
                              },
                            )}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-col gap-2">
                        <p className="text-xs text-[#6B7280]">
                          {intl.formatMessage({ id: "visits.details.team" })}
                        </p>
                        <div className="flex flex-col gap-2">
                          {teamMembers.length > 0 ? (
                            teamMembers.map((member) => (
                              <div
                                key={member?.id}
                                className="flex min-w-0 items-center gap-2"
                              >
                                <VisitTeamAvatar
                                  name={member?.name ?? ""}
                                  imageUrl={member?.imageUrl}
                                />
                                <span
                                  className="truncate text-sm text-foreground"
                                  title={member?.name ?? ""}
                                >
                                  {member?.name ?? ""}
                                </span>
                              </div>
                            ))
                          ) : (
                            <p className="text-sm text-[#6B7280]">
                              {intl.formatMessage({
                                id: "visits.details.team.unassigned",
                              })}
                            </p>
                          )}
                        </div>
                        {teamReminderText ? (
                          <p className="mt-1 text-xs italic text-[#6B7280]">
                            {teamReminderText}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </section>

                  {products.length > 0 ? (
                    <section className="rounded-lg border-[0.5px] border-[#3C3C434A] bg-white overflow-hidden">
                      <div className="border-b-[0.5px] border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-4 py-3">
                        <h4 className="text-sm font-medium text-[var(--color-text-primary)]">
                          {intl.formatMessage({
                            id: "visits.details.products.title",
                          })}
                        </h4>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-start text-xs text-[#6B7280]">
                              <th className="px-4 py-2 font-medium">
                                {intl.formatMessage({
                                  id: "visits.details.products.productTitle",
                                })}
                              </th>
                              <th className="px-4 py-2 font-medium">
                                {intl.formatMessage({
                                  id: "visits.details.products.quantity",
                                })}
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {products.map((row, idx) => (
                              <tr
                                key={`${row.title}-${idx}`}
                                className="border-b border-[#F3F4F6] last:border-0"
                              >
                                <td className="px-4 py-2 text-[#111827]">
                                  {row.title}
                                </td>
                                <td className="px-4 py-2 text-[#374151]">
                                  {row.quantity}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </section>
                  ) : null}
                </div>
              </div>

              <div className={tab === "client" ? "block" : "hidden"}>
                <div
                  id="visit-details-panel-client"
                  role="tabpanel"
                  aria-labelledby="visit-details-tab-client"
                  aria-hidden={tab !== "client"}
                  className="flex flex-col gap-4"
                >
                  <section className="rounded-lg border-[0.5px] border-[#3C3C434A] bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] px-4 py-3">
                      <div>
                        <h4 className="text-sm font-medium text-[var(--color-text-primary)]">
                          {intl.formatMessage({
                            id: "visits.details.contacts",
                          })}
                        </h4>
                        <p className="text-xs text-[#6B7280] mt-0.5">
                          {intl.formatMessage(
                            { id: "visits.details.contactsCount" },
                            { count: contacts.length },
                          )}
                        </p>
                      </div>
                      {Number.isFinite(clientId) ? (
                        <button
                          type="button"
                          onClick={openClientTab}
                          className="text-sm font-medium text-[#4F46E5] hover:underline"
                        >
                          {intl.formatMessage({
                            id: "visits.details.viewClient",
                          })}
                        </button>
                      ) : null}
                    </div>
                    <div className="px-4 py-3 space-y-3">
                      {primaryContactName ? (
                        <div>
                          <p className="text-xs font-medium text-[#6B7280]">
                            {intl.formatMessage({
                              id: "visits.details.primaryContact",
                            })}
                          </p>
                          <p className="text-sm font-medium text-[#111827]">
                            {primaryContactName}
                          </p>
                        </div>
                      ) : (
                        <p className="text-sm text-[#9CA3AF]">—</p>
                      )}
                      {otherContacts.length > 0 ? (
                        <ul className="m-0 list-none space-y-3 border-t border-[#E5E7EB] p-0 pt-3">
                          {otherContacts.map((c, idx) => (
                            <li
                              key={idx}
                              className="flex flex-col gap-2 min-[361px]:flex-row min-[361px]:items-start min-[361px]:justify-between"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-[#111827]">
                                  {formatContactName(c)}
                                </p>
                                {pickString(c.role) ? (
                                  <p className="text-xs text-[#6B7280] [overflow-wrap:anywhere]">
                                    {pickString(c.role)}
                                  </p>
                                ) : null}
                              </div>
                              <div className="min-w-0 text-sm min-[361px]:ml-auto min-[361px]:w-auto min-[361px]:shrink-0 min-[361px]:text-end">
                                {pickString(c.email) ? (
                                  <span className="block cursor-default text-[#111827] [overflow-wrap:anywhere]">
                                    {pickString(c.email)}
                                  </span>
                                ) : null}
                                {formatContactPhone(c) ? (
                                  <a
                                    href={`tel:${formatContactPhone(c)}`}
                                    className="block text-[#111827] [overflow-wrap:anywhere] hover:underline"
                                  >
                                    {formatContactPhone(c)}
                                  </a>
                                ) : null}
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  </section>

                  <section className="rounded-lg border-[0.5px] border-[#3C3C434A] bg-white">
                    <div className="px-4 py-3 text-start">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[#6B7280]">
                          {intl.formatMessage({
                            id: "visits.details.property",
                          })}
                        </p>
                        <p className="text-sm text-[#111827] mt-1">
                          {[titleLine, bodyLine].filter(Boolean).join(", ") ||
                            "—"}
                        </p>
                      </div>
                    </div>
                  </section>
                </div>
              </div>

              <div className={tab === "notes" ? "block" : "hidden"}>
                <div
                  id="visit-details-panel-notes"
                  role="tabpanel"
                  aria-labelledby="visit-details-tab-notes"
                  aria-hidden={tab !== "notes"}
                >
                  <VisitDetailsNotesTab
                    isOpen={isOpen}
                    module={isRequestSource ? "service_request" : "visit"}
                    moduleId={
                      isRequestSource
                        ? Number(activeRequestId)
                        : visitNumericId
                    }
                    jobId={isRequestSource ? undefined : activeJobId}
                    notes={notes}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>

      <DeleteConfirmationModal
        isOpen={pendingDelete && Boolean(activeVisitId) && isOpen && !isRequestSource}
        title={intl.formatMessage({ id: "jobs.visits.deleteTitle" })}
        message={intl.formatMessage({ id: "jobs.visits.deleteConfirm" })}
        onClose={() => setPendingDelete(false)}
        onConfirm={() => {
          if (!activeVisitId) return;
          setPendingDelete(false);
          setSuspendVisitQuery(true);
          deleteVisit.mutate(activeVisitId, {
            onSuccess: () => {
              toast.success(intl.formatMessage({ id: "deletedSuccessfully" }));
              setPendingDelete(false);
              onClose();
              onMutated?.();
            },
            onError: () => {
              setSuspendVisitQuery(false);
            },
          });
        }}
        cancelLabel={intl.formatMessage({ id: "settings.cancel" })}
        confirmLabel={intl.formatMessage({ id: "jobs.visits.deleteOk" })}
      />

      {isRequestSource ? (
        <AssessmentCompletedModal
          isOpen={assessmentCompletedModalOpen}
          requestId={activeRequestId || undefined}
          onClose={() => setAssessmentCompletedModalOpen(false)}
          onDismiss={() => {
            onMutated?.();
            onClose();
          }}
          onArchive={() => {
            if (!activeRequestId) return;
            updateRequestStatus.mutate(
              {
                requestId: activeRequestId,
                status: ServiceRequestStatusEnum.Archived,
                isUnarchive: 0,
              },
              { onSuccess: handleRequestStatusActionSuccess },
            );
          }}
          onLeaveAsCompleted={() => {
            if (
              !activeRequestId ||
              statusKey === ServiceRequestStatusEnum.Archived
            ) {
              return;
            }
            updateRequestStatus.mutate(
              {
                requestId: activeRequestId,
                status: ServiceRequestStatusEnum.AssessmentComplete,
                isUnarchive: 0,
              },
              { onSuccess: handleRequestStatusActionSuccess },
            );
          }}
        />
      ) : null}
    </>
  );
}
