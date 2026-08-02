import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { useBlocker, useNavigate } from "react-router-dom";
import { Modal, SyncfusionButton, SyncfusionSelect } from "@jadwalh-field/ui";
import { toast } from "react-toastify";
import {
  useGetClientHubSettings,
  useUpdateClientHubSettings,
  type ClientHubSettingsData,
} from "@/services/settings-service";
import { ClientHubSkeleton } from "./ClientHubSkeleton";
import {
  HiOutlineClipboardDocument,
  HiOutlineInbox,
  HiOutlineCalendarDays,
  HiOutlinePhone,
  HiOutlineArrowRightOnRectangle,
  HiMiniPlus,
  HiMiniXMark,
  HiOutlineClock,
  HiOutlineMapPin,
} from "react-icons/hi2";

// ─── Toggle switch ────────────────────────────────────────────────────────────
// track: 40×22 px pill; knob: 18×18 px circle; on → translate 18 px
function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="inline-flex flex-shrink-0 cursor-pointer items-center border-none bg-transparent p-0 focus:outline-none"
    >
      <span
        className="relative h-[22px] w-10 flex-shrink-0 rounded-full transition-colors duration-150"
        style={{ backgroundColor: checked ? "#4F46E5" : "#D1D5DB" }}
      >
        <span
          className="absolute left-[2px] top-[2px] h-[18px] w-[18px] rounded-full bg-white shadow-sm transition-transform duration-150"
          style={{ transform: checked ? "translateX(18px)" : "translateX(0)" }}
        />
      </span>
    </button>
  );
}

// ─── Setting row (toggle left, preview right) ─────────────────────────────────
// CSS: display:grid; grid-template-columns:minmax(0,1fr) 300px; gap:24px; align-items:start
function SettingRow({
  title,
  description,
  checked,
  onChange,
  preview,
  borderTop = false,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  preview?: React.ReactNode;
  borderTop?: boolean;
}) {
  const intl = useIntl();
  return (
    <div
      className={`grid items-start gap-4 md:grid-cols-[1fr_300px] md:gap-6${borderTop ? " mt-2 border-t border-[#E5E7EB] pt-5" : ""}`}
    >
      {/* Control: toggle + text */}
      <div className="flex items-start gap-3">
        <ToggleSwitch checked={checked} onChange={onChange} label={title} />
        <div className="flex flex-col" style={{ gap: "2px" }}>
          <span className="text-[14px] font-bold text-[#111827]">{title}</span>
          <span className="text-[13px] leading-[1.5] text-[#6B7280]">
            {description}
          </span>
        </div>
      </div>
      {/* Preview column */}
      {preview != null && (
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold text-[#374151]">
            {intl.formatMessage({ id: "settings.clientHub.preview" })}
          </span>
          {preview}
        </div>
      )}
    </div>
  );
}

// ─── Menu-visibility preview ──────────────────────────────────────────────────
// CSS: padding:12px; border:hairline; border-radius:8px; gap:2px; flex-col
// Active item: bg:gray-100 NOT indigo; icon gray-700
// New-request button + icon: color:accent-indigo
function MenuPreview({ showQuotesInvoices }: { showQuotesInvoices: boolean }) {
  const intl = useIntl();
  return (
    <div
      className="flex flex-col rounded-[8px] border border-[#E5E7EB] bg-white p-3"
      style={{ gap: "2px" }}
    >
      {/* "+ New Request" button */}
      <div className="mb-2 flex h-10 items-center justify-center gap-2 rounded-[8px] border border-[#D1D5DB] text-[14px] font-semibold text-[#111827]">
        <HiMiniPlus className="h-4 w-4 text-[#4F46E5]" />
        {intl.formatMessage({ id: "settings.clientHub.newRequest" })}
      </div>
      {/* Requests – active item */}
      <div className="flex h-9 items-center gap-[10px] rounded-[8px] bg-[#F3F4F6] px-[10px] text-[14px] font-semibold text-[#111827]">
        <HiOutlineInbox className="h-[17px] w-[17px] flex-shrink-0 text-[#374151]" />
        {intl.formatMessage({ id: "settings.clientHub.requests" })}
      </div>
      {showQuotesInvoices && (
        <div className="flex h-9 items-center gap-[10px] rounded-[8px] px-[10px] text-[14px] font-medium text-[#374151]">
          <svg
            className="h-[17px] w-[17px] flex-shrink-0 text-[#9CA3AF]"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
            aria-hidden
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          {intl.formatMessage({ id: "settings.clientHub.quotes" })}
        </div>
      )}
      {/* Appointments */}
      <div className="flex h-9 items-center gap-[10px] rounded-[8px] px-[10px] text-[14px] font-medium text-[#374151]">
        <HiOutlineCalendarDays className="h-[17px] w-[17px] flex-shrink-0 text-[#9CA3AF]" />
        {intl.formatMessage({ id: "settings.clientHub.appointments" })}
      </div>
      {/* Quotes & Invoices (visible when toggle is ON) */}
      {showQuotesInvoices && (
        <div className="flex h-9 items-center gap-[10px] rounded-[8px] px-[10px] text-[14px] font-medium text-[#374151]">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            className="h-[17px] w-[17px] flex-shrink-0 text-[#9CA3AF]"
            aria-hidden="true"
          >
            <path d="M12 17V7"></path>
            <path d="M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8"></path>
            <path d="M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z"></path>
          </svg>
          {intl.formatMessage({ id: "settings.clientHub.invoices" })}
        </div>
      )}
      {/* Divider */}
      <div className="my-2 h-px bg-[#E5E7EB]" />
      {/* Contact Us */}
      <div className="flex h-9 items-center gap-[10px] rounded-[8px] px-[10px] text-[14px] font-medium text-[#374151]">
        <HiOutlinePhone className="h-[17px] w-[17px] flex-shrink-0 text-[#9CA3AF]" />
        {intl.formatMessage({ id: "settings.clientHub.contactUs" })}
      </div>
      {/* Log Out */}
      <div className="flex h-9 items-center gap-[10px] rounded-[8px] px-[10px] text-[14px] font-medium text-[#374151]">
        <HiOutlineArrowRightOnRectangle className="h-[17px] w-[17px] flex-shrink-0 text-[#9CA3AF]" />
        {intl.formatMessage({ id: "settings.clientHub.logOut" })}
      </div>
    </div>
  );
}

// ─── Signature / Approve-Quote preview ───────────────────────────────────────
// Active tab: bg:accent-indigo, color:white
// Inactive tab: bg:gray-100, color:gray-500
// Fill button: bg:accent-indigo (NOT black)
// Disclaimer: italic
function SignaturePreview({ requireSignature }: { requireSignature: boolean }) {
  const intl = useIntl();
  return (
    <div className="overflow-hidden rounded-[8px] border border-[#E5E7EB] bg-white shadow-[0_1px_2px_#1018280d]">
      {/* Modal header */}
      <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-[#F9FAFB] px-3 py-[10px]">
        <span className="text-[14px] font-bold text-[#111827]">
          {intl.formatMessage({ id: "settings.clientHub.approveQuote" })}
        </span>
        <HiMiniXMark className="h-4 w-4 text-[#9CA3AF]" />
      </div>
      {/* Modal body */}
      <div className="flex flex-col gap-3 p-3">
        {requireSignature ? (
          <>
            {/* Draw / Type tabs – inline-flex with individual backgrounds */}
            <div className="inline-flex gap-1">
              <span className="rounded-[4px] bg-[#4F46E5] px-[10px] py-1 text-[12px] font-semibold text-white">
                {intl.formatMessage({ id: "settings.clientHub.draw" })}
              </span>
              <span className="rounded-[4px] bg-[#F3F4F6] px-[10px] py-1 text-[12px] font-semibold text-[#6B7280]">
                {intl.formatMessage({ id: "settings.clientHub.type" })}
              </span>
            </div>
            {/* Signature pad: 84 px tall, relative for absolute children */}
            <div className="relative h-[84px] overflow-hidden rounded-[8px] border border-[#D1D5DB]">
              <span className="absolute end-2 top-[6px] rounded-[4px] border border-[#D1D5DB] bg-white px-[6px] py-[1px] text-[11px] text-[#6B7280]">
                {intl.formatMessage({ id: "settings.clientHub.clear" })}
              </span>
              {/* Signature line: dashed, 22 px from bottom */}
              <div className="pointer-events-none absolute inset-x-3 bottom-[22px] border-t border-dashed border-[#D1D5DB]" />
              {/* Hint text: centered under the line (matches client-hub approve modal) */}
              <span className="pointer-events-none absolute bottom-[6px] left-1/2 z-[1] -translate-x-1/2 whitespace-nowrap text-center text-[11px] text-[#9CA3AF]">
                {intl.formatMessage({
                  id: "settings.clientHub.writeSignature",
                })}
              </span>
            </div>
            {/* Disclaimer – italic */}
            <p className="text-[11px] italic leading-[1.5] text-[#6B7280]">
              {intl.formatMessage({
                id: "settings.clientHub.writeSignatureDescription",
              })}
            </p>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 px-2 pb-2 pt-3 text-center">
            <p className="text-[14px] font-bold text-[#374151]">
              {intl.formatMessage({ id: "settings.clientHub.thankYou" })}
            </p>
            <p className="text-[11px] italic leading-[1.5] text-[#6B7280]">
              {intl.formatMessage({
                id: "settings.clientHub.approveClickDesc",
              })}
            </p>
          </div>
        )}
        {/* Actions */}
        <div className="flex items-center justify-end gap-2">
          <span className="rounded-[8px] border border-[#D1D5DB] bg-white px-3 py-[6px] text-[13px] font-semibold text-[#111827]">
            {intl.formatMessage({ id: "cancel" })}
          </span>
          <span className="rounded-[8px] bg-[#4F46E5] px-3 py-[6px] text-[13px] font-semibold text-white">
            {intl.formatMessage({ id: "settings.clientHub.approve" })}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Totals / request-changes preview ────────────────────────────────────────
// Fill button: bg:accent-indigo
function TotalsPreview({
  showRequestChanges,
}: {
  showRequestChanges: boolean;
}) {
  const intl = useIntl();
  return (
    <div className="flex flex-col gap-2 rounded-[8px] border border-[#E5E7EB] bg-white p-3 shadow-[0_1px_2px_#1018280d]">
      <div className="flex items-center justify-between text-[13px] text-[#374151]">
        <span>{intl.formatMessage({ id: "settings.clientHub.subtotal" })}</span>
        <span>30.00 {intl.formatMessage({ id: "currency.sar" })}</span>
      </div>
      <div className="flex items-center justify-between text-[13px] text-[#374151]">
        <span>
          {intl.formatMessage({ id: "settings.clientHub.tax" })} (4.0%)
        </span>
        <span>1.20 {intl.formatMessage({ id: "currency.sar" })}</span>
      </div>
      {/* Total row: bold + top border */}
      <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-2 text-[13px] font-bold text-[#111827]">
        <span>{intl.formatMessage({ id: "settings.clientHub.total" })}</span>
        <span>31.20 {intl.formatMessage({ id: "currency.sar" })}</span>
      </div>
      <p className="pt-1 text-[11px] leading-[1.5] text-[#6B7280]">
        {intl.formatMessage({ id: "settings.clientHub.quoteValidDescription" })}
      </p>
      <div className="flex items-center justify-end gap-2">
        {showRequestChanges && (
          <span className="rounded-[8px] border border-[#D1D5DB] bg-white px-3 py-[6px] text-[13px] font-semibold text-[#111827]">
            {intl.formatMessage({ id: "settings.clientHub.requestChange" })}
          </span>
        )}
        <span className="rounded-[8px] bg-[#4F46E5] px-3 py-[6px] text-[13px] font-semibold text-white">
          {intl.formatMessage({ id: "settings.clientHub.approve" })}
        </span>
      </div>
    </div>
  );
}

// ─── Appointment preview ──────────────────────────────────────────────────────
// Date: 15 px bold; lines: items-start + icon mt-[1px]
function AppointmentPreview({ showTime }: { showTime: boolean }) {
  const intl = useIntl();
  return (
    <div className="flex flex-col gap-3 rounded-[8px] border border-[#E5E7EB] bg-white p-4 shadow-[0_1px_2px_#1018280d]">
      <div className="text-[15px] font-bold text-[#111827]">
        {intl.formatMessage({ id: "settings.clientHub.appointmentDate" })}
      </div>
      {showTime && (
        <div className="flex items-start gap-2 text-[13px] text-[#374151]">
          <HiOutlineClock className="mt-[1px] h-4 w-4 flex-shrink-0 text-[#9CA3AF]" />
          <span>2:00 {intl.formatMessage({ id: "time.pm" })}</span>
        </div>
      )}
      <div className="flex items-start gap-2 text-[13px] text-[#374151]">
        <HiOutlineMapPin className="mt-[1px] h-4 w-4 flex-shrink-0 text-[#9CA3AF]" />
        <span>
          King Fahd Rd, Al Olaya
          <br />
          Riyadh 12211
        </span>
      </div>
    </div>
  );
}

// ─── Card shell ───────────────────────────────────────────────────────────────
// CSS: border-radius:12px; box-shadow:shadow-card; cardHead p-4; sectionTitle 17px bold
function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-[12px] border border-[#E5E7EB] bg-white shadow-[0_1px_2px_#1018280d]">
      <div className="border-b border-[#E5E7EB] bg-[#F9FAFB] p-4">
        <span className="text-[17px] font-bold text-[#111827]">{title}</span>
      </div>
      {/* cardBody: padding 16px, gap 16px, flex-col */}
      <div className="flex flex-col gap-4 p-4">{children}</div>
    </div>
  );
}

// ─── Group section within the Settings card ───────────────────────────────────
// CSS: gap:16px flex-col; heading: 13px bold gray-900 (NOT uppercase)
// divided: padding-top:20px; border-top:hairline
function GroupSection({
  heading,
  divided = false,
  children,
}: {
  heading: string;
  divided?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`flex flex-col gap-4${divided ? " border-t border-[#E5E7EB] pt-5" : ""}`}
    >
      <span className="text-[13px] font-bold text-[#111827]">{heading}</span>
      {children}
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function ClientHubTab() {
  const intl = useIntl();
  const navigate = useNavigate();

  const {
    data: settingsData,
    isPending,
    isError,
    refetch,
  } = useGetClientHubSettings();

  const saveMutation = useUpdateClientHubSettings();

  const [settings, setSettings] = useState<ClientHubSettingsData | null>(null);
  const originalSettingsRef = useRef<ClientHubSettingsData | null>(null);

  useEffect(() => {
    if (settingsData) {
      setSettings(settingsData);
      originalSettingsRef.current = settingsData;
    }
  }, [settingsData]);

  const hasUnsavedChanges = useCallback(() => {
    if (originalSettingsRef.current == null || settings == null) return false;
    return (
      JSON.stringify(originalSettingsRef.current) !== JSON.stringify(settings)
    );
  }, [settings]);

  const blocker = useBlocker(hasUnsavedChanges);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges()) e.preventDefault();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const patch = (partial: Partial<ClientHubSettingsData>) =>
    setSettings((prev) => (prev ? { ...prev, ...partial } : prev));

  const handleSave = () => {
    if (!settings) return;
    saveMutation.mutate(settings, {
      onSuccess: () => {
        originalSettingsRef.current = { ...settings };
      },
    });
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSave();
  };

  if (isPending && !settingsData) return <ClientHubSkeleton />;

  if (isError) {
    return (
      <div className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-6">
        <p className="text-sm font-medium text-red-800">
          {intl.formatMessage({ id: "settings.clientHub.loadFailed" })}
        </p>
        <SyncfusionButton variant="outline" onClick={() => refetch()}>
          {intl.formatMessage({ id: "settings.clientHub.retry" })}
        </SyncfusionButton>
      </div>
    );
  }

  if (!settings) return null;

  return (
    <form
      id="client-hub-form"
      onSubmit={handleFormSubmit}
      className="flex flex-col gap-6 pb-8"
    >
      {/* ── Page header ── */}
      {/* CSS: _pageHead: p-5 bg-gray-50 border hairline border-radius:12px flex-col gap-2 */}
      <header className="flex flex-col gap-2 rounded-[12px] border border-[#E5E7EB] bg-[#F9FAFB] p-5">
        {/* CSS: _pageTitle: 22px bold tracking-[-0.3px] */}
        <h2 className="text-[22px] font-bold leading-tight tracking-[-0.3px] text-[#111827]">
          {intl.formatMessage({ id: "settings.clientHub.title" })}
        </h2>
        {/* CSS: _lead: 13px line-height:1.6 gray-500 */}
        <p className="max-w-[760px] text-[13px] leading-[1.6] text-[#6B7280]">
          {intl.formatMessage({ id: "settings.clientHub.description" })}{" "}
          <a
            href="https://help.jadwalh.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#4F46E5] no-underline hover:underline"
          >
            {intl.formatMessage({ id: "settings.clientHub.helpCenter" })}
          </a>
          .
        </p>
      </header>

      {/* ── Settings card (toggles) ── */}
      <Card
        title={intl.formatMessage({ id: "settings.clientHub.settingsLabel" })}
      >
        {/* Group 1: Menu visibility */}
        <GroupSection
          heading={intl.formatMessage({
            id: "settings.clientHub.menuVisibility",
          })}
        >
          <SettingRow
            title={intl.formatMessage({
              id: "settings.clientHub.quotesAndInvoices",
            })}
            description={intl.formatMessage({
              id: "settings.clientHub.quotesAndInvoicesDesc",
            })}
            checked={settings.show_quotes_invoices_menu}
            onChange={(v) => patch({ show_quotes_invoices_menu: v })}
            preview={
              <MenuPreview
                showQuotesInvoices={settings.show_quotes_invoices_menu}
              />
            }
          />
        </GroupSection>

        {/* Group 2: Quote approval */}
        <GroupSection
          heading={intl.formatMessage({
            id: "settings.clientHub.quoteApproval",
          })}
          divided
        >
          <SettingRow
            title={intl.formatMessage({
              id: "settings.clientHub.requireSignature",
            })}
            description={intl.formatMessage({
              id: "settings.clientHub.requireSignatureDesc",
            })}
            checked={settings.require_signature_on_approval}
            onChange={(v) => patch({ require_signature_on_approval: v })}
            preview={
              <SignaturePreview
                requireSignature={settings.require_signature_on_approval}
              />
            }
          />
          {/* CSS: ._settingRow + ._settingRow → mt-2 pt-5 border-top */}
          <SettingRow
            title={intl.formatMessage({
              id: "settings.clientHub.clientsRequestChanges",
            })}
            description={intl.formatMessage({
              id: "settings.clientHub.clientsRequestChangesDesc",
            })}
            checked={settings.allow_request_changes_on_quote}
            onChange={(v) => patch({ allow_request_changes_on_quote: v })}
            preview={
              <TotalsPreview
                showRequestChanges={settings.allow_request_changes_on_quote}
              />
            }
            borderTop
          />
        </GroupSection>

        {/* Group 3: Appointments */}
        <GroupSection
          heading={intl.formatMessage({
            id: "settings.clientHub.appointments",
          })}
          divided
        >
          <SettingRow
            title={intl.formatMessage({
              id: "settings.clientHub.showScheduledTime",
            })}
            description={intl.formatMessage({
              id: "settings.clientHub.showScheduledTimeDesc",
            })}
            checked={settings.show_scheduled_appointment}
            onChange={(v) => patch({ show_scheduled_appointment: v })}
            preview={
              <AppointmentPreview
                showTime={settings.show_scheduled_appointment}
              />
            }
          />
        </GroupSection>
      </Card>

      {/* ── Request and booking forms ── */}
      {/* <Card title={intl.formatMessage({ id: "settings.clientHub.requestBookingForms" })}>
        <p className="text-[13px] leading-[1.5] text-[#6B7280]">
          {intl.formatMessage({ id: "settings.clientHub.requestBookingFormsDesc" })}
        </p>

        <div className="flex flex-col gap-2">
          <label className="text-[13px] font-medium text-[#374151]">
            {intl.formatMessage({ id: "settings.clientHub.requestForm" })}
          </label>
          <SyncfusionSelect
            dataSource={[]}
            fields={{ text: "text", value: "value" }}
            placeholder={intl.formatMessage({ id: "settings.clientHub.defaultForm" })}
            value={settings.request_form_id ?? undefined}
            change={(e: { value: number | null }) => patch({ request_form_id: e.value ?? null })}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-[13px] font-medium text-[#374151]">
            {intl.formatMessage({ id: "settings.clientHub.bookingForm" })}
          </label>
          <SyncfusionSelect
            dataSource={[]}
            fields={{ text: "text", value: "value" }}
            placeholder={intl.formatMessage({ id: "settings.clientHub.noForm" })}
            value={settings.booking_form_id ?? undefined}
            change={(e: { value: number | null }) => patch({ booking_form_id: e.value ?? null })}
          />
        </div>

        <div className="flex flex-col gap-3 border-t border-[#E5E7EB] pt-2">
          <span className="text-[14px] font-bold text-[#111827]">
            {intl.formatMessage({ id: "settings.clientHub.primaryButton" })}
          </span>
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => patch({ primary_button: "requests" })}
              className="flex cursor-pointer items-start gap-3 border-none bg-transparent p-0 text-left"
            >
              <span
                className="mt-[1px] h-[18px] w-[18px] flex-shrink-0 rounded-full transition-colors"
                style={{
                  border:
                    settings.primary_button === "requests"
                      ? "5px solid #4F46E5"
                      : "2px solid #D1D5DB",
                }}
              />
              <div className="flex flex-col" style={{ gap: "2px" }}>
                <span className="text-[14px] font-bold text-[#111827]">
                  {intl.formatMessage({ id: "settings.clientHub.requests" })}
                </span>
                <span className="text-[13px] leading-[1.5] text-[#6B7280]">
                  {intl.formatMessage({ id: "settings.clientHub.requestsDesc" })}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => patch({ primary_button: "bookings" })}
              className="flex cursor-pointer items-start gap-3 border-none bg-transparent p-0 text-left"
            >
              <span
                className="mt-[1px] h-[18px] w-[18px] flex-shrink-0 rounded-full transition-colors"
                style={{
                  border:
                    settings.primary_button === "bookings"
                      ? "5px solid #4F46E5"
                      : "2px solid #D1D5DB",
                }}
              />
              <div className="flex flex-col" style={{ gap: "2px" }}>
                <span className="text-[14px] font-bold text-[#111827]">
                  {intl.formatMessage({ id: "settings.clientHub.bookings" })}
                </span>
                <span className="text-[13px] leading-[1.5] text-[#6B7280]">
                  {intl.formatMessage({ id: "settings.clientHub.bookingsDesc" })}
                </span>
              </div>
            </button>
          </div>
        </div>
      </Card> */}

      {/* ── Referrals settings ── */}
      {/* <Card title={intl.formatMessage({ id: "settings.clientHub.referrals" })}>
        <div className="flex items-center justify-between gap-4">
          <span className="text-[14px] font-bold text-[#111827]">
            {intl.formatMessage({ id: "settings.clientHub.clientsCanRefer" })}
          </span>
          <ToggleSwitch
            checked={settings.clients_can_refer}
            onChange={(v) => patch({ clients_can_refer: v })}
            label={intl.formatMessage({ id: "settings.clientHub.clientsCanRefer" })}
          />
        </div>
        <p className="text-[13px] leading-[1.5] text-[#6B7280]">
          {intl.formatMessage({ id: "settings.clientHub.clientsCanReferDesc" })}
        </p>
        <p className="text-[13px] leading-[1.5] text-[#6B7280]">
          {intl.formatMessage({ id: "settings.clientHub.referralRequestsNote" })}{" "}
          <button
            type="button"
            onClick={() => navigate("/settings/requests")}
            className="cursor-pointer border-none bg-transparent p-0 text-[#4F46E5] hover:underline"
          >
            {intl.formatMessage({ id: "settings.clientHub.requestsSettings" })}
          </button>
          .
        </p>
        <div className="flex items-start justify-between gap-4 border-t border-[#E5E7EB] pt-3">
          <div className="flex flex-col" style={{ gap: "2px" }}>
            <span className="text-[14px] font-bold text-[#111827]">
              {intl.formatMessage({ id: "settings.clientHub.templates" })}
            </span>
            <p className="text-[13px] leading-[1.5] text-[#6B7280]">
              {intl.formatMessage({ id: "settings.clientHub.templatesDesc" })}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate("/settings/emails-text-messages")}
            className="flex-shrink-0 cursor-pointer border-none bg-transparent p-0 text-[14px] font-semibold text-[#4F46E5] hover:underline"
          >
            {intl.formatMessage({ id: "settings.clientHub.edit" })}
          </button>
        </div>
      </Card> */}

      {/* ── Share login page ── */}
      <Card
        title={intl.formatMessage({ id: "settings.clientHub.shareLoginPage" })}
      >
        <p className="text-[13px] leading-[1.5] text-[#6B7280]">
          {intl.formatMessage({ id: "settings.clientHub.shareLoginPageDesc" })}
        </p>
        <div className="flex items-center gap-3">
          <SyncfusionButton
            variant="outline"
            disabled={!settings.client_hub_login_url}
            onClick={() => {
              if (!settings.client_hub_login_url) return;
              void navigator.clipboard.writeText(settings.client_hub_login_url);
              toast.success(
                intl.formatMessage({ id: "settings.clientHub.urlCopied" }),
              );
            }}
          >
            <div className="flex items-center gap-2">
              <HiOutlineClipboardDocument className="h-4 w-4" />
              {intl.formatMessage({ id: "settings.clientHub.copyUrl" })}
            </div>
          </SyncfusionButton>
          <input
            readOnly
            value={settings.client_hub_login_url || ""}
            placeholder="—"
            className="min-w-0 flex-1 rounded-[8px] border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-[13px] text-[#374151] outline-none focus:border-[#4F46E5]"
            style={{ height: "38px" }}
          />
        </div>
      </Card>

      {/* ── Unsaved-changes blocker ── */}
      <Modal
        isOpen={blocker.state === "blocked"}
        onClose={() => {
          if (blocker.state === "blocked") blocker.reset();
        }}
        title={intl.formatMessage({ id: "settings.unsavedChangesTitle" })}
        closeOnBackdropClick={false}
        buttons={[
          {
            click: () => {
              if (blocker.state === "blocked") blocker.reset();
            },
            buttonModel: {
              content: intl.formatMessage({ id: "settings.stay" }),
            },
          },
          {
            click: () => {
              if (blocker.state === "blocked") blocker.proceed();
            },
            buttonModel: {
              isPrimary: true,
              cssClass:
                "bg-black! text-white! hover:bg-black! hover:text-white!",
              content: intl.formatMessage({ id: "settings.discardChanges" }),
            },
          },
        ]}
      >
        <p className="text-[#374151]">
          {intl.formatMessage({ id: "settings.unsavedChangesMessage" })}
        </p>
      </Modal>
    </form>
  );
}
