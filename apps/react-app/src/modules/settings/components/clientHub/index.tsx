import { useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { useMediaQuery } from "usehooks-ts";
import {
  SyncfusionButton,
  SyncfusionSelect,
  SyncfusionSwitch,
} from "@jadwalh-field/ui";
import { toast } from "react-toastify";
import {
  useGetClientHubSettings,
  useUpdateClientHubSettings,
  type ClientHubSettingsData,
} from "@/services/settings-service";
import { ClientHubSkeleton } from "./ClientHubSkeleton";
import {
  HiOutlineClipboardDocument,
  HiOutlineEye,
} from "react-icons/hi2";

function ClientHubSettingsCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="w-full rounded-lg border-[0.5px] border-[#3C3C434A] bg-white shadow-none">
      <h2 className="flex h-[52px] items-center rounded-t-lg border-b border-[#3C3C434A] bg-[#F9FAFB] px-5 py-3 text-sm font-semibold text-[#111827]">
        {title}
      </h2>
      <div className="flex flex-col">{children}</div>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
  showBorder = true,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  showBorder?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-start gap-4 px-5 py-4 ${showBorder ? "border-b border-[#E5E7EB]" : ""}`}
    >
      <div className="flex items-center gap-3 shrink-0">
        <SyncfusionSwitch
          checked={checked}
          change={() => onChange(!checked)}
        />
     </div>
      <div className="flex-1 space-y-1">
        <p className="m-0 text-sm font-medium text-[#111827]">{label}</p>
        <p className="m-0 text-xs text-[#6B7280]">{description}</p>
      </div>
    </div>
  );
}

export default function ClientHubTab() {
  const intl = useIntl();
  const isMobile = useMediaQuery("(max-width: 1000px)");

  // const {
  //   data: settingsData,
  //   isPending,
  //   isError,
  //   refetch,
  // } = useGetClientHubSettings();
  const isPending = false;
  const isError = false;
  const refetch = () => {};
  const settingsData: ClientHubSettingsData = useMemo(() => ({
    show_quotes_invoices: true,
    require_client_signature: true,
    clients_can_request_changes: true,
    show_scheduled_time: true,
    request_form_id: 1,
    booking_form_id: 2,
    primary_button: "requests",
    clients_can_refer: true,
    client_hub_url: "https://www.google.com",
  }), []);

  const saveMutation = useUpdateClientHubSettings();

  const [settings, setSettings] = useState<ClientHubSettingsData | null>(null);

  useEffect(() => {
    if (settingsData) {
      setSettings(settingsData);
    }
  }, [settingsData]);

  const patch = (partial: Partial<ClientHubSettingsData>) => {
    setSettings((prev) => (prev ? { ...prev, ...partial } : prev));
  };

  const handleSave = () => {
    if (!settings) return;
    saveMutation.mutate(settings, {
      onError: (err: unknown) => {
        toast.error(
          err instanceof Error
            ? err.message
            : intl.formatMessage({ id: "auth.errorGeneric" }),
        );
      },
    });
  };

  if (isPending && !settingsData) {
    return <ClientHubSkeleton />;
  }

  if (isError) {
    return (
      <div
        className={`flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-6 ${isMobile ? "w-full" : "w-[630px] max-w-[630px]"}`}
      >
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

  const isSaving = saveMutation.isPending;

  return (
    <div
      className={`flex flex-col gap-5 ${isMobile ? "w-full" : "w-[630px] max-w-[630px]"}`}
    >
      {/* Menu visibility */}
      <ClientHubSettingsCard
        title={intl.formatMessage({ id: "settings.clientHub.menuVisibility" })}
      >
        <ToggleRow
          label={intl.formatMessage({
            id: "settings.clientHub.quotesAndInvoices",
          })}
          description={intl.formatMessage({
            id: "settings.clientHub.quotesAndInvoicesDesc",
          })}
          checked={settings.show_quotes_invoices}
          onChange={(v) => patch({ show_quotes_invoices: v })}
          showBorder={false}
        />
      </ClientHubSettingsCard>

      {/* Quote approval */}
      <ClientHubSettingsCard
        title={intl.formatMessage({ id: "settings.clientHub.quoteApproval" })}
      >
        <ToggleRow
          label={intl.formatMessage({
            id: "settings.clientHub.requireSignature",
          })}
          description={intl.formatMessage({
            id: "settings.clientHub.requireSignatureDesc",
          })}
          checked={settings.require_client_signature}
          onChange={(v) => patch({ require_client_signature: v })}
          showBorder={true}
        />
        <ToggleRow
          label={intl.formatMessage({
            id: "settings.clientHub.clientsRequestChanges",
          })}
          description={intl.formatMessage({
            id: "settings.clientHub.clientsRequestChangesDesc",
          })}
          checked={settings.clients_can_request_changes}
          onChange={(v) => patch({ clients_can_request_changes: v })}
          showBorder={false}
        />
      </ClientHubSettingsCard>

      {/* Appointments */}
      <ClientHubSettingsCard
        title={intl.formatMessage({ id: "settings.clientHub.appointments" })}
      >
        <ToggleRow
          label={intl.formatMessage({
            id: "settings.clientHub.showScheduledTime",
          })}
          description={intl.formatMessage({
            id: "settings.clientHub.showScheduledTimeDesc",
          })}
          checked={settings.show_scheduled_time}
          onChange={(v) => patch({ show_scheduled_time: v })}
          showBorder={false}
        />
      </ClientHubSettingsCard>

      {/* Request and booking forms */}
      {/* <ClientHubSettingsCard
        title={intl.formatMessage({
          id: "settings.clientHub.requestBookingForms",
        })}
      >
        <div className="flex flex-col gap-4 px-5 py-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[#111827]">
              {intl.formatMessage({ id: "settings.clientHub.requestForm" })}
            </label>
            <SyncfusionSelect
              dataSource={[]}
              fields={{ text: "text", value: "value" }}
              placeholder={intl.formatMessage({
                id: "settings.clientHub.noForm",
              })}
              value={settings.request_form_id ?? undefined}
              change={(e: any) =>
                patch({ request_form_id: e.value ?? null })
              }
              className="w-full"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[#111827]">
              {intl.formatMessage({ id: "settings.clientHub.bookingForm" })}
            </label>
            <SyncfusionSelect
              dataSource={[]}
              fields={{ text: "text", value: "value" }}
              placeholder={intl.formatMessage({
                id: "settings.clientHub.noForm",
              })}
              value={settings.booking_form_id ?? undefined}
              change={(e: any) =>
                patch({ booking_form_id: e.value ?? null })
              }
              className="w-full"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[#111827]">
              {intl.formatMessage({
                id: "settings.clientHub.primaryButton",
              })}
            </label>
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 text-sm text-[#111827] cursor-pointer">
                <input
                  type="radio"
                  name="primary_button"
                  value="requests"
                  checked={settings.primary_button === "requests"}
                  onChange={() => patch({ primary_button: "requests" })}
                  className="accent-[#4F46E5]"
                />
                {intl.formatMessage({ id: "settings.clientHub.requests" })}
              </label>
              <label className="flex items-center gap-2 text-sm text-[#111827] cursor-pointer">
                <input
                  type="radio"
                  name="primary_button"
                  value="bookings"
                  checked={settings.primary_button === "bookings"}
                  onChange={() => patch({ primary_button: "bookings" })}
                  className="accent-[#4F46E5]"
                />
                {intl.formatMessage({ id: "settings.clientHub.bookings" })}
              </label>
            </div>
          </div>
        </div>
      </ClientHubSettingsCard> */}

      {/* Referrals settings */}
      {/* <ClientHubSettingsCard
        title={intl.formatMessage({ id: "settings.clientHub.referrals" })}
      >
        <ToggleRow
          label={intl.formatMessage({
            id: "settings.clientHub.clientsCanRefer",
          })}
          description={intl.formatMessage({
            id: "settings.clientHub.clientsCanReferDesc",
          })}
          checked={settings.clients_can_refer}
          onChange={(v) => patch({ clients_can_refer: v })}
          showBorder={false}
        />
      </ClientHubSettingsCard> */}

      {/* Share login page */}
      <ClientHubSettingsCard
        title={intl.formatMessage({
          id: "settings.clientHub.shareLoginPage",
        })}
      >
        <div className="flex items-center gap-3 px-5 py-4">
          <code className="flex-1 truncate rounded-md border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2 text-sm text-[#374151]">
            {settings.client_hub_url || "—"}
          </code>
          <SyncfusionButton
            variant="outline"
            disabled={!settings.client_hub_url}
            onClick={() => {
              if (!settings.client_hub_url) return;
              void navigator.clipboard.writeText(settings.client_hub_url);
              toast.success(
                intl.formatMessage({ id: "settings.clientHub.urlCopied" }),
              );
            }}
          >
            <HiOutlineClipboardDocument className="h-4 w-4" />
            {intl.formatMessage({ id: "settings.clientHub.copyUrl" })}
          </SyncfusionButton>
        </div>
      </ClientHubSettingsCard>

      {/* Save button */}
      <SyncfusionButton
        variant="primary"
        className="self-start"
        disabled={isSaving}
        onClick={handleSave}
      >
        {intl.formatMessage({ id: "settings.clientHub.updateSettings" })}
      </SyncfusionButton>
    </div>
  );
}
