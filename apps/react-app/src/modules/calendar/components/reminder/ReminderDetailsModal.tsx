import { useState, useCallback } from "react";
import { useIntl } from "react-intl";
import { useNavigate } from "react-router-dom";
import { HiChevronRight, HiChevronLeft } from "react-icons/hi2";
import { FiCalendar, FiPhone, FiMail } from "react-icons/fi";
import { MdOutlineReceiptLong } from "react-icons/md";
import { Modal, DeleteConfirmationModal, SyncfusionButton } from "@jadwalh-field/ui";
import {
  useGetReminderView,
  useDeleteReminder,
  type ReminderClient,
} from "@/services/reminders-service";
import { formatPropertyAddressCardLine } from "@/utils/propertyAddressSelect";
import type { CalendarReminder } from "../../types";

// ─── Types ────────────────────────────────────────────────────────────────────

type ReminderDetailsTab = "info" | "client";

function resolveReminderClientPhone(
  client: ReminderClient | null | undefined,
): string | null {
  if (!client) return null;

  const directPhone = client.phone?.trim();
  if (directPhone) return directPhone;

  const nationalNumber = client.phone_national_number?.trim();
  if (!nationalNumber) return null;

  const countryCode = client.phone_country_code?.trim() ?? "";
  return `${countryCode}${nationalNumber}`;
}

interface ReminderDetailsModalProps {
  reminderId: number | null;
  reminder: CalendarReminder | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: () => void;
}

// ─── Component ────────────────────────────────────────────────────────────────

function getClientDetailRowClass(isRtl: boolean, alignTop = false) {
  return [
    "grid w-full gap-x-4 text-start",
    isRtl
      ? "grid-cols-[9rem_minmax(0,1fr)_auto]"
      : "grid-cols-[4.5rem_minmax(0,1fr)_auto]",
    alignTop ? "items-start" : "items-center",
    "py-2",
  ].join(" ");
}

const CLIENT_DETAIL_LABEL_CLASS =
  "min-w-0 text-sm text-[var(--color-text-primary)]";

const CLIENT_DETAIL_LINK_LABEL_CLASS =
  "min-w-0 text-sm text-accent underline underline-offset-2";

const CLIENT_DETAIL_VALUE_CLASS = "min-w-0";

export function ReminderDetailsModal({
  reminderId,
  reminder,
  isOpen,
  onClose,
  onEdit,
}: ReminderDetailsModalProps) {
  const { formatMessage, formatDate, locale } = useIntl();
  const navigate = useNavigate();
  const isRtl = locale.toLowerCase().startsWith("ar");
  const ChevronIcon = isRtl ? HiChevronLeft : HiChevronRight;

  const [activeTab, setActiveTab] = useState<ReminderDetailsTab>("info");
  const [showMoreActions, setShowMoreActions] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const { data: view, isLoading } = useGetReminderView(reminderId, {
    enabled: isOpen && reminderId != null && reminderId > 0,
  });

  const deleteReminder = useDeleteReminder();

  const handleDelete = useCallback(() => {
    if (!reminderId) return;
    deleteReminder.mutate(reminderId, {
      onSuccess: () => {
        setShowDeleteConfirm(false);
        onClose();
      },
    });
  }, [reminderId, deleteReminder, onClose]);

  const handleCreateInvoice = useCallback(() => {
    const clientId = view?.client?.id ?? reminder?.clientId ?? 0;
    if (!clientId) return;

    // view.module_id is the authoritative job/entity ID once the detail is loaded.
    // Fall back through reminder.moduleId then reminder.jobId for the pre-load case.
    const jobId = view?.module_id ?? reminder?.moduleId ?? reminder?.jobId ?? 0;

    const params = new URLSearchParams({
      from_job: "1",
      client_id: String(clientId),
    });

    if (jobId > 0) {
      params.set("job_id", String(jobId));
    }

    const clientName =
      [view?.client?.first_name, view?.client?.last_name].filter(Boolean).join(" ").trim() ||
      reminder?.clientName?.trim() ||
      "";
    if (clientName) {
      params.set("client_name", clientName);
    }

    navigate(`/invoices/new?${params.toString()}`);
    onClose();
  }, [view, reminder, navigate, onClose]);

  // Date / time header line
  const dateLabel = view?.start_date
    ? formatDate(new Date(`${view.start_date}T00:00:00`), {
        month: "short",
        day: "numeric",
        year: "numeric",
        numberingSystem: "latn",
      })
    : reminder?.startDate
      ? formatDate(new Date(`${reminder.startDate}T00:00:00`), {
          month: "short",
          day: "numeric",
          year: "numeric",
          numberingSystem: "latn",
        })
      : "";

  const isAnytime = view ? view.is_any_time : (reminder?.isAnytime ?? true);
  const startTimeRaw = view?.start_time ?? reminder?.startTime ?? "";
  const timeLabel = isAnytime
    ? formatMessage({ id: "calendar.reminder.anytime" })
    : startTimeRaw;

  const isCompleted = view?.is_completed ?? reminder?.isCompleted ?? false;
  const moduleType = view?.module_type ?? reminder?.moduleType ?? "job";
  // module_id is the parent entity's own ID (job ID when module_type="job",
  // service-request ID when module_type="service_request").
  // jobId is the explicit job_id field — used as final fallback in case the
  // calendar events endpoint doesn't populate module_id for reminder events.
  const navId =
    view?.module_id ?? reminder?.moduleId ?? reminder?.jobId ?? 0;

  // ─── Info tab ──────────────────────────────────────────────────────────────

  const infoContent = (
    <div className="space-y-3">
      {(view?.details ?? reminder?.description) ? (
        <div>
          <p className="mb-1 text-xs font-medium text-[#6B7280]">
            {formatMessage({ id: "calendar.reminder.detailsLabel" })}
          </p>
          <p className="text-sm leading-relaxed text-[#374151]">
            {view?.details ?? reminder?.description}
          </p>
        </div>
      ) : null}

      <div>
        <p className="mb-1 text-xs font-medium text-[#6B7280]">
          {moduleType === "service_request"
            ? formatMessage({ id: "calendar.reminder.request" })
            : formatMessage({ id: "calendar.reminder.job" })}
        </p>
        {navId > 0 ? (
          <button
            type="button"
            onClick={() => {
              navigate(
                moduleType === "service_request"
                  ? `/requests/${navId}`
                  : `/jobs/${navId}`,
              );
              onClose();
            }}
            className="flex items-center gap-1 text-sm font-medium text-[#4F46E5] underline underline-offset-2 hover:text-[#4338CA]"
          >
            {view?.module_title ||
              reminder?.moduleTitle ||
              (moduleType === "service_request"
                ? formatMessage(
                    { id: "calendar.reminder.requestLabel" },
                    { number: reminder?.jobNumber || navId },
                  )
                : formatMessage(
                    { id: "calendar.reminder.jobLabel" },
                    { jobNumber: reminder?.jobNumber || navId },
                  ))}
            <ChevronIcon className="h-4 w-4 shrink-0" aria-hidden />
          </button>
        ) : null}
      </div>

      <div>
        <p className="mb-1 text-xs font-medium text-[#6B7280]">
          {formatMessage({ id: "calendar.reminder.assignedTo" })}
        </p>
        {(view?.assignees?.length ?? reminder?.assigneeNames.length ?? 0) > 0 ? (
          <div className="flex flex-wrap gap-2">
            {(view?.assignees ?? []).map((a) => (
              <span
                key={a.id}
                className="inline-flex h-7 items-center rounded border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 text-xs text-foreground"
              >
                {[a.first_name, a.last_name].filter(Boolean).join(" ") || String(a.id)}
              </span>
            ))}
            {/* Fallback when view not yet loaded */}
            {!view &&
              reminder?.assigneeNames.map((name) => (
                <span
                  key={name}
                  className="inline-flex h-7 items-center rounded border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 text-xs text-foreground"
                >
                  {name}
                </span>
              ))}
          </div>
        ) : (
          <span className="inline-flex h-7 items-center gap-1.5 rounded border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 text-xs text-[#6B7280]">
            <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#E5E7EB] text-[10px]">
              ✕
            </span>
            {formatMessage({ id: "calendar.reminder.unassigned" })}
          </span>
        )}
      </div>
    </div>
  );

  // ─── Client tab ────────────────────────────────────────────────────────────

  const client = view?.client ?? null;
  const clientPhone = resolveReminderClientPhone(client);
  const clientName = client
    ? [client.title_value, client.first_name, client.last_name]
        .filter(Boolean)
        .join(" ")
        .trim() || reminder?.clientName
    : reminder?.clientName;

  const clientContent = (
    <div className="space-y-3">
      {/* Client details section */}
      <div className="border-y border-[#E5E7EB] py-1">
        <p className="py-2 text-sm font-semibold text-[var(--color-text-primary)]">
          {formatMessage({ id: "calendar.reminder.clientDetails" })}
        </p>
        <div className="space-y-1 pb-1">
          {/* Name */}
          {(client?.id ?? reminder?.clientId ?? 0) > 0 ? (
            <button
              type="button"
              onClick={() => {
                navigate(`/clients/${client?.id ?? reminder?.clientId}`);
                onClose();
              }}
              className={getClientDetailRowClass(isRtl)}
            >
              <span className={CLIENT_DETAIL_LINK_LABEL_CLASS}>
                {formatMessage({ id: "calendar.reminder.clientName" })}
              </span>
              <span className={`${CLIENT_DETAIL_VALUE_CLASS} truncate text-sm text-accent underline underline-offset-2`}>
                {clientName}
              </span>
              <ChevronIcon
                className="h-4 w-4 shrink-0 text-[#0D2B46]"
                aria-hidden
              />
            </button>
          ) : (
            <div className={getClientDetailRowClass(isRtl)}>
              <span className={CLIENT_DETAIL_LABEL_CLASS}>
                {formatMessage({ id: "calendar.reminder.clientName" })}
              </span>
              <span className={`${CLIENT_DETAIL_VALUE_CLASS} truncate text-sm text-[var(--color-text-primary)]`}>
                {clientName}
              </span>
            </div>
          )}

          {/* Phone — only if present */}
          {clientPhone ? (
            <div className={getClientDetailRowClass(isRtl)}>
              <span className={CLIENT_DETAIL_LABEL_CLASS}>
                {formatMessage({ id: "calendar.reminder.clientPhone" })}
              </span>
              <span className={`${CLIENT_DETAIL_VALUE_CLASS} text-sm text-[var(--color-text-primary)] ![direction:ltr] [unicode-bidi:plaintext]`}>
                {clientPhone}
              </span>
              <a
                href={`tel:${clientPhone}`}
                aria-label={formatMessage({ id: "calendar.reminder.clientPhone" })}
                className="shrink-0 text-[#0D2B46] transition-opacity hover:opacity-80"
              >
                <FiPhone className="h-4 w-4" aria-hidden />
              </a>
            </div>
          ) : null}

          {/* Email */}
          {client?.email ? (
            <div className={getClientDetailRowClass(isRtl)}>
              <span className={CLIENT_DETAIL_LABEL_CLASS}>
                {formatMessage({ id: "calendar.reminder.clientEmail" })}
              </span>
              <span className={`${CLIENT_DETAIL_VALUE_CLASS} truncate text-sm text-[var(--color-text-primary)] ![direction:ltr] [unicode-bidi:plaintext]`}>
                {client.email}
              </span>
              <a
                href={`mailto:${client.email}`}
                aria-label={formatMessage({ id: "calendar.reminder.clientEmail" })}
                className="shrink-0 text-[#0D2B46] transition-opacity hover:opacity-80"
              >
                <FiMail className="h-4 w-4" aria-hidden />
              </a>
            </div>
          ) : null}
        </div>
      </div>

      {/* Property section */}
      {client?.addresses && client.addresses.length > 0 ? (
        <div className="border-y border-[#E5E7EB] py-1">
          <p className="py-2 text-sm font-semibold text-[var(--color-text-primary)]">
            {formatMessage({ id: "calendar.reminder.property" })}
          </p>
          <div className="space-y-1 pb-1">
            {client.addresses.map((addr) => (
              <button
                key={addr.id}
                type="button"
                onClick={() => {
                  navigate(`/clients/${client.id}?tab=properties`);
                  onClose();
                }}
                className={getClientDetailRowClass(isRtl, true)}
              >
                <span className={CLIENT_DETAIL_LINK_LABEL_CLASS}>
                  {formatMessage({ id: "calendar.reminder.address" })}
                </span>

                <div className={`${CLIENT_DETAIL_VALUE_CLASS} flex flex-col gap-1`}>
                  <span className="min-w-0 whitespace-pre-wrap text-start text-sm text-accent underline underline-offset-2">
                    {addr.title}
                  </span>
                  <span className="min-w-0 whitespace-pre-wrap text-start text-sm text-accent underline underline-offset-2">
                    {formatPropertyAddressCardLine(addr)}
                  </span>
                </div>
                <ChevronIcon
                  className="mt-0.5 h-4 w-4 shrink-0 self-start text-[#0D2B46]"
                  aria-hidden
                />
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {/* Loading state when view not yet fetched */}
      {!client && isLoading ? (
        <p className="text-sm text-[#9CA3AF]">
          {formatMessage({ id: "loading" })}
        </p>
      ) : null}
    </div>
  );

  const TABS: { id: ReminderDetailsTab; labelId: string }[] = [
    { id: "info", labelId: "calendar.reminder.tabInfo" },
    { id: "client", labelId: "calendar.reminder.tabClient" },
  ];

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={formatMessage({ id: "calendar.reminder.detailsTitle" })}
        maxWidth="580px"
        className="reminder-details-modal"
        contentClassName="flex flex-col min-h-0 overflow-hidden"
        closeButtonLabel={formatMessage({ id: "calendar.reminder.close" })}
      >
        <div className="flex flex-col min-h-0">
          {/* ── Header row: title + date/time ─────────────────────────────── */}
          <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] pb-4 pt-1">
            <h2 className="text-sm font-semibold leading-snug text-foreground">
              {view?.title ??
                formatMessage(
                  { id: "calendar.reminder.title" },
                  {
                    clientName: reminder?.clientName ?? "",
                    jobNumber: reminder?.jobNumber ?? "",
                  },
                )}
            </h2>
            <div className="flex shrink-0 items-center gap-1.5 text-sm text-[#374151]">
              <FiCalendar className="h-4 w-4 shrink-0 text-[#6B7280]" aria-hidden />
              <span>
                {dateLabel} {timeLabel}
              </span>
            </div>
          </div>

          {/* ── Action buttons ────────────────────────────────────────────── */}
          <div className="flex items-center gap-3 border-b border-[#E5E7EB] py-3">
            {!isCompleted && moduleType !== "service_request" ? (
              <SyncfusionButton
                variant="primary"
                className="flex-1"
                onClick={handleCreateInvoice}
              >
                <span className="flex items-center justify-center gap-2">
                  <MdOutlineReceiptLong className="h-4 w-4" aria-hidden />
                  {formatMessage({ id: "calendar.reminder.createInvoice" })}
                </span>
              </SyncfusionButton>
            ) : null}

            {/* More Actions dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowMoreActions((v) => !v)}
                className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#374151] transition-colors hover:bg-[#F9FAFB]"
              >
                <span className="text-black">•••</span>
                {formatMessage({ id: "calendar.reminder.moreActions" })}
              </button>
              {showMoreActions ? (
                <div className="absolute end-0 top-full z-50 mt-1 w-36 rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreActions(false);
                      onEdit();
                    }}
                    className="block w-full px-4 py-2.5 text-start text-sm text-foreground hover:bg-[#F3F4F6]"
                  >
                    {formatMessage({ id: "calendar.reminder.edit" })}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowMoreActions(false);
                      setShowDeleteConfirm(true);
                    }}
                    className="block w-full px-4 py-2.5 text-start text-sm text-red-600 hover:bg-[#FEF2F2]"
                  >
                    {formatMessage({ id: "calendar.reminder.deleteTitle" })}
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          {/* ── Tab nav ───────────────────────────────────────────────────── */}
          <div className="border-b border-[#E5E7EB]">
            <div role="tablist" className="flex">
              {TABS.map(({ id, labelId }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === id}
                  onClick={() => setActiveTab(id)}
                  className={[
                    "me-6 py-3 text-sm font-medium transition-colors",
                    activeTab === id
                      ? "border-b-2 border-[#4F46E5] text-[#4F46E5]"
                      : "border-b-2 border-transparent text-muted hover:text-foreground",
                  ].join(" ")}
                >
                  {formatMessage({ id: labelId })}
                </button>
              ))}
            </div>
          </div>

          {/* ── Tab content ───────────────────────────────────────────────── */}
          <div className="min-h-0 flex-1 overflow-y-auto py-3">
            <div
              role="tabpanel"
              aria-label={formatMessage({ id: "calendar.reminder.tabInfo" })}
              hidden={activeTab !== "info"}
            >
              {infoContent}
            </div>
            <div
              role="tabpanel"
              aria-label={formatMessage({ id: "calendar.reminder.tabClient" })}
              hidden={activeTab !== "client"}
            >
              {clientContent}
            </div>
          </div>
        </div>
      </Modal>

      {/* Delete confirmation */}
      <DeleteConfirmationModal
        isOpen={showDeleteConfirm}
        title={formatMessage({ id: "calendar.reminder.deleteTitle" })}
        message={formatMessage({ id: "calendar.reminder.deleteMessage" })}
        confirmLabel={formatMessage({ id: "calendar.reminder.deleteConfirm" })}
        cancelLabel={formatMessage({ id: "calendar.reminder.deleteCancel" })}
        confirmDisabled={deleteReminder.isPending}
        onConfirm={handleDelete}
        onClose={() => setShowDeleteConfirm(false)}
      />
    </>
  );
}
