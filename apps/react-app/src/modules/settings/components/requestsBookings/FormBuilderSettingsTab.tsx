import { useCallback, useMemo, useState, type ReactNode } from "react";
import { useIntl } from "react-intl";
import { FiChevronDown } from "react-icons/fi";
import { HiOutlineClipboardDocument } from "react-icons/hi2";
import { SyncfusionInput, SyncfusionSwitch } from "@jadwalh-field/ui";
import { toast } from "react-toastify";
import type { FormEfficientSchedulingConfig } from "@/services/forms-service";
import { buildEmbedCode, buildPublicFormUrl } from "./form-share-links";

export type EfficientSchedulingMode =
  | "drive_time_limit"
  | "fixed_buffer"
  | "none";

export type BookingIntervalMinutes = 30 | 60 | 120 | 180 | 240;

export interface FormBuilderSettingsValues {
  title: string;
  description: string;
  formPagesEnabled: boolean;
  isDefault: boolean;
  requireAssessmentApproval: boolean;
  serviceAreaEnabled: boolean;
  earliestBusinessDays: number;
  bookingIntervalMinutes: BookingIntervalMinutes;
  efficientSchedulingMode: EfficientSchedulingMode;
  driveTimeMinutes: number;
  fixedBufferMinutes: 30 | 60;
}

interface FormBuilderSettingsTabProps {
  values: FormBuilderSettingsValues;
  onChange: (patch: Partial<FormBuilderSettingsValues>) => void;
  isBookingForm: boolean;
  isAssessmentForm: boolean;
  hasBookingQuestion: boolean;
  onSetAsDefault: () => void;
  onEditServiceArea: () => void;
  formUuid?: string | null;
  formId: number;
  setDefaultPending?: boolean;
}

type SettingsAccordionId =
  | "bookingAvailability"
  | "efficientScheduling"
  | "googleBusiness"
  | "googleAnalytics"
  | "shareLinks";

const BOOKING_INTERVAL_OPTIONS: BookingIntervalMinutes[] = [
  30, 60, 120, 180, 240,
];

export function resolveEfficientSchedulingMode(
  config: FormEfficientSchedulingConfig | null | undefined,
): EfficientSchedulingMode {
  if (!config?.is_enabled) return "none";
  if (config.mode === "drive_time_limit") return "drive_time_limit";
  if (config.mode === "fixed_buffer") return "fixed_buffer";
  if (config.drive_time_minutes != null) return "drive_time_limit";
  if (config.buffer_minutes != null) return "fixed_buffer";
  return "none";
}

export function buildEfficientSchedulingPayload(
  values: Pick<
    FormBuilderSettingsValues,
    "efficientSchedulingMode" | "driveTimeMinutes" | "fixedBufferMinutes"
  >,
): FormEfficientSchedulingConfig {
  const mode = values.efficientSchedulingMode;
  if (mode === "none") {
    return {
      is_enabled: false,
      mode: null,
      drive_time_minutes: null,
      buffer_minutes: null,
    };
  }
  if (mode === "drive_time_limit") {
    return {
      is_enabled: true,
      mode: "drive_time_limit",
      drive_time_minutes: values.driveTimeMinutes,
      buffer_minutes: null,
    };
  }
  return {
    is_enabled: true,
    mode: "fixed_buffer",
    drive_time_minutes: null,
    buffer_minutes: values.fixedBufferMinutes,
  };
}

export function FormBuilderSettingsTab({
  values,
  onChange,
  isBookingForm,
  isAssessmentForm,
  hasBookingQuestion,
  onSetAsDefault,
  onEditServiceArea,
  formUuid,
  formId,
  setDefaultPending = false,
}: FormBuilderSettingsTabProps) {
  const intl = useIntl();
  const [openAccordion, setOpenAccordion] = useState<SettingsAccordionId | null>(
    null,
  );

  const shareUrl = useMemo(() => {
    const uuid = formUuid?.trim() || "";
    return uuid ? buildPublicFormUrl(uuid) : "";
  }, [formUuid]);

  const embedCode = useMemo(() => {
    const uuid = formUuid?.trim() || "";
    if (!uuid || !shareUrl || !Number.isFinite(formId) || formId <= 0) {
      return "";
    }
    return buildEmbedCode(shareUrl, uuid, formId);
  }, [formId, formUuid, shareUrl]);

  const copyText = useCallback(
    async (text: string, successMessageId: string) => {
      if (!text) {
        toast.warn(
          intl.formatMessage({
            id: "settings.requestsBookings.share.unavailable",
          }),
        );
        return;
      }
      try {
        await navigator.clipboard.writeText(text);
        toast.success(intl.formatMessage({ id: successMessageId }));
      } catch {
        toast.error(
          intl.formatMessage({
            id: "settings.requestsBookings.share.copyFailed",
          }),
        );
      }
    },
    [intl],
  );

  const formPagesLocked = isBookingForm || hasBookingQuestion;
  const bookingSettingsEnabled = hasBookingQuestion || isBookingForm;
  const requireApprovalEnabled = isAssessmentForm;

  const toggleAccordion = (id: SettingsAccordionId) => {
    setOpenAccordion((prev) => (prev === id ? null : id));
  };

  const formPagesHint = formPagesLocked
    ? intl.formatMessage({
        id: "settings.requestsBookings.formPagesHintBooking",
      })
    : intl.formatMessage({
        id: "settings.requestsBookings.formPagesHint",
      });

  const defaultLabel = isBookingForm
    ? intl.formatMessage({
        id: "settings.requestsBookings.bookingDefaultToggle",
      })
    : intl.formatMessage({
        id: "settings.requestsBookings.requestDefaultToggle",
      });

  const defaultHint = isBookingForm
    ? intl.formatMessage({
        id: "settings.requestsBookings.bookingDefaultHint",
      })
    : intl.formatMessage({
        id: "settings.requestsBookings.requestDefaultHint",
      });

  return (
    <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-4 py-4">
      <SyncfusionInput
        width="100%"
        fullWidth
        label={intl.formatMessage({
          id: "settings.requestsBookings.formTitleLabel",
        })}
        placeholder={intl.formatMessage({
          id: "settings.requestsBookings.formTitlePlaceholder",
        })}
        value={values.title}
        maxLength={100}
        change={(e: { value?: string }) =>
          onChange({ title: String(e.value ?? "").slice(0, 100) })
        }
      />

      <div className="[&_.e-input-group]:!h-auto [&_textarea]:!min-h-[72px] [&_textarea]:!h-auto [&_textarea]:resize-y">
        <SyncfusionInput
          width="100%"
          fullWidth
          multiline
          rows={3}
          label={intl.formatMessage({
            id: "settings.requestsBookings.formDescriptionLabel",
          })}
          placeholder={intl.formatMessage({
            id: "settings.requestsBookings.descriptionPlaceholder",
          })}
          value={values.description}
          maxLength={500}
          change={(e: { value?: string }) =>
            onChange({ description: String(e.value ?? "").slice(0, 500) })
          }
        />
      </div>

      <SettingsToggleRow
        label={intl.formatMessage({
          id: "settings.requestsBookings.formPagesToggle",
        })}
        hint={formPagesHint}
        checked={formPagesLocked ? true : values.formPagesEnabled}
        disabled={formPagesLocked}
        onChange={(checked) => onChange({ formPagesEnabled: checked })}
      />

      <SettingsToggleRow
        label={defaultLabel}
        hint={defaultHint}
        checked={values.isDefault}
        disabled={values.isDefault || setDefaultPending}
        onChange={(checked) => {
          if (checked && !values.isDefault) {
            onSetAsDefault();
          }
        }}
      />

      <SettingsToggleRow
        label={intl.formatMessage({
          id: "settings.requestsBookings.requireApprovalToggle",
        })}
        hint={intl.formatMessage({
          id: "settings.requestsBookings.requireApprovalHint",
        })}
        checked={requireApprovalEnabled ? values.requireAssessmentApproval : false}
        disabled={!requireApprovalEnabled}
        onChange={(checked) =>
          onChange({ requireAssessmentApproval: checked })
        }
      />

      {(isBookingForm || hasBookingQuestion) && (
        <SettingsToggleRow
          label={intl.formatMessage({
            id: "settings.requestsBookings.serviceAreaToggle",
          })}
          hint={
            <>
              {intl.formatMessage({
                id: "settings.requestsBookings.serviceAreaRequiresAddress",
              })}{" "}
              <button
                type="button"
                onClick={onEditServiceArea}
                className="cursor-pointer border-0 bg-transparent p-0 text-inherit underline decoration-solid text-[#15803D] hover:text-[#166534]"
              >
                {intl.formatMessage({
                  id: "settings.requestsBookings.editServiceArea",
                })}
                .
              </button>
            </>
          }
          checked={values.serviceAreaEnabled}
          onChange={(checked) => onChange({ serviceAreaEnabled: checked })}
        />
      )}

      <div className="flex flex-col gap-2 pt-1">
        <SettingsAccordion
          title={intl.formatMessage({
            id: "settings.requestsBookings.bookingAvailabilityTitle",
          })}
          open={openAccordion === "bookingAvailability"}
          onToggle={() => toggleAccordion("bookingAvailability")}
        >
          {!bookingSettingsEnabled ? (
            <p className="m-0 text-xs leading-relaxed text-[#6B7280]">
              {intl.formatMessage({
                id: "settings.requestsBookings.bookingSettingsDisabledHint",
              })}
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-[#111827]">
                  {intl.formatMessage({
                    id: "settings.requestsBookings.earliestAvailabilityTitle",
                  })}
                </span>
                <p className="m-0 text-xs leading-relaxed text-[#6B7280]">
                  {intl.formatMessage({
                    id: "settings.requestsBookings.earliestAvailabilityHint",
                  })}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <SyncfusionInput
                    width={72}
                    fullWidth={false}
                    type="text"
                    maxLength={3}
                    value={String(values.earliestBusinessDays)}
                    change={(e: { value?: string }) => {
                      const raw = String(e.value ?? "")
                        .replace(/\D/g, "")
                        .slice(0, 3);
                      if (raw === "") {
                        onChange({ earliestBusinessDays: 1 });
                        return;
                      }
                      const n = Number(raw);
                      if (!Number.isFinite(n)) return;
                      onChange({
                        earliestBusinessDays: Math.max(0, Math.min(365, n)),
                      });
                    }}
                    htmlAttributes={
                      {
                        inputMode: "numeric",
                        pattern: "[0-9]*",
                      } as unknown as Record<string, string>
                    }
                  />
                  <span className="text-sm text-[#374151]">
                    {intl.formatMessage({
                      id: "settings.requestsBookings.businessDaysAway",
                    })}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium text-[#111827]">
                  {intl.formatMessage({
                    id: "settings.requestsBookings.bookingIntervalTitle",
                  })}
                </span>
                <p className="m-0 text-xs leading-relaxed text-[#6B7280]">
                  {intl.formatMessage({
                    id: "settings.requestsBookings.bookingIntervalHint",
                  })}
                </p>
                <div className="mt-1 flex flex-col gap-2">
                  {BOOKING_INTERVAL_OPTIONS.map((minutes) => (
                    <label
                      key={minutes}
                      className="flex cursor-pointer items-center gap-2"
                    >
                      <input
                        type="radio"
                        name="bookingInterval"
                        checked={values.bookingIntervalMinutes === minutes}
                        onChange={() =>
                          onChange({ bookingIntervalMinutes: minutes })
                        }
                        className="h-4 w-4 accent-[#15803D]"
                      />
                      <span className="text-sm text-[#374151]">
                        {formatIntervalLabel(intl, minutes)}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}
        </SettingsAccordion>

        <SettingsAccordion
          title={intl.formatMessage({
            id: "settings.requestsBookings.efficientSchedulingAccordionTitle",
          })}
          open={openAccordion === "efficientScheduling"}
          onToggle={() => toggleAccordion("efficientScheduling")}
        >
          {!bookingSettingsEnabled ? (
            <p className="m-0 text-xs leading-relaxed text-[#6B7280]">
              {intl.formatMessage({
                id: "settings.requestsBookings.bookingSettingsDisabledHint",
              })}
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              <p className="m-0 text-xs leading-relaxed text-[#6B7280]">
                {intl.formatMessage({
                  id: "settings.requestsBookings.efficientSchedulingDetailHint",
                })}
              </p>

              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="radio"
                  name="efficientSchedulingMode"
                  checked={values.efficientSchedulingMode === "drive_time_limit"}
                  onChange={() =>
                    onChange({ efficientSchedulingMode: "drive_time_limit" })
                  }
                  className="mt-0.5 h-4 w-4 accent-[#15803D]"
                />
                <div className="flex flex-1 flex-col gap-1">
                  <span className="text-sm font-medium text-[#111827]">
                    {intl.formatMessage({
                      id: "settings.requestsBookings.driveTimeLimitTitle",
                    })}
                  </span>
                  <p className="m-0 text-xs leading-relaxed text-[#6B7280]">
                    {intl.formatMessage({
                      id: "settings.requestsBookings.driveTimeLimitLabel",
                    })}
                  </p>
                  {values.efficientSchedulingMode === "drive_time_limit" && (
                    <div className="mt-2 flex items-center gap-2">
                      <SyncfusionInput
                        width={100}
                        fullWidth={false}
                        type="text"
                        maxLength={3}
                        value={String(values.driveTimeMinutes)}
                        change={(e: { value?: string }) => {
                          const raw = String(e.value ?? "")
                            .replace(/\D/g, "")
                            .slice(0, 3);
                          if (raw === "") {
                            onChange({ driveTimeMinutes: 30 });
                            return;
                          }
                          const n = Number(raw);
                          if (!Number.isFinite(n)) return;
                          onChange({
                            driveTimeMinutes: Math.max(1, Math.min(240, n)),
                          });
                        }}
                        htmlAttributes={
                          {
                            inputMode: "numeric",
                            pattern: "[0-9]*",
                          } as unknown as Record<string, string>
                        }
                      />
                      <span className="text-sm text-[#6B7280]">
                        {intl.formatMessage({
                          id: "settings.requestsBookings.minutes",
                        })}
                      </span>
                    </div>
                  )}
                </div>
              </label>

              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="radio"
                  name="efficientSchedulingMode"
                  checked={values.efficientSchedulingMode === "fixed_buffer"}
                  onChange={() =>
                    onChange({ efficientSchedulingMode: "fixed_buffer" })
                  }
                  className="mt-0.5 h-4 w-4 accent-[#15803D]"
                />
                <div className="flex flex-1 flex-col gap-1">
                  <span className="text-sm font-medium text-[#111827]">
                    {intl.formatMessage({
                      id: "settings.requestsBookings.fixedBufferTitle",
                    })}
                  </span>
                  <p className="m-0 text-xs leading-relaxed text-[#6B7280]">
                    {intl.formatMessage({
                      id: "settings.requestsBookings.fixedBufferLabel",
                    })}
                  </p>
                  {values.efficientSchedulingMode === "fixed_buffer" && (
                    <div className="mt-2 flex flex-col gap-2">
                      <label className="flex cursor-pointer items-center gap-2">
                        <input
                          type="radio"
                          name="fixedBufferMinutes"
                          checked={values.fixedBufferMinutes === 30}
                          onChange={() => onChange({ fixedBufferMinutes: 30 })}
                          className="h-4 w-4 accent-[#15803D]"
                        />
                        <span className="text-sm text-[#374151]">
                          {intl.formatMessage({
                            id: "settings.requestsBookings.buffer30min",
                          })}
                        </span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-2">
                        <input
                          type="radio"
                          name="fixedBufferMinutes"
                          checked={values.fixedBufferMinutes === 60}
                          onChange={() => onChange({ fixedBufferMinutes: 60 })}
                          className="h-4 w-4 accent-[#15803D]"
                        />
                        <span className="text-sm text-[#374151]">
                          {intl.formatMessage({
                            id: "settings.requestsBookings.buffer1hour",
                          })}
                        </span>
                      </label>
                    </div>
                  )}
                </div>
              </label>

              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="radio"
                  name="efficientSchedulingMode"
                  checked={values.efficientSchedulingMode === "none"}
                  onChange={() => onChange({ efficientSchedulingMode: "none" })}
                  className="mt-0.5 h-4 w-4 accent-[#15803D]"
                />
                <div className="flex flex-1 flex-col gap-1">
                  <span className="text-sm font-medium text-[#111827]">
                    {intl.formatMessage({
                      id: "settings.requestsBookings.noTimeRestrictionsTitle",
                    })}
                  </span>
                </div>
              </label>
            </div>
          )}
        </SettingsAccordion>

        <SettingsAccordion
          title={intl.formatMessage({
            id: "settings.requestsBookings.googleBusinessProfileTitle",
          })}
          open={openAccordion === "googleBusiness"}
          onToggle={() => toggleAccordion("googleBusiness")}
        >
          <p className="m-0 text-xs leading-relaxed text-[#6B7280]">
            {intl.formatMessage({
              id: "settings.requestsBookings.settingsPostponed",
            })}
          </p>
        </SettingsAccordion>

        <SettingsAccordion
          title={intl.formatMessage({
            id: "settings.requestsBookings.googleAnalyticsTitle",
          })}
          open={openAccordion === "googleAnalytics"}
          onToggle={() => toggleAccordion("googleAnalytics")}
        >
          <p className="m-0 text-xs leading-relaxed text-[#6B7280]">
            {intl.formatMessage({
              id: "settings.requestsBookings.settingsPostponed",
            })}
          </p>
        </SettingsAccordion>

        <SettingsAccordion
          title={intl.formatMessage({
            id: "settings.requestsBookings.shareLinksTitle",
          })}
          open={openAccordion === "shareLinks"}
          onToggle={() => toggleAccordion("shareLinks")}
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <p className="m-0 text-xs leading-relaxed text-[#6B7280]">
                {intl.formatMessage({
                  id: "settings.requestsBookings.shareLinksCopyHint",
                })}
              </p>
              <ShareCopyField
                value={shareUrl}
                ariaLabel={intl.formatMessage({
                  id: "settings.requestsBookings.share.linkAria",
                })}
                copyLabel={intl.formatMessage({
                  id: "settings.requestsBookings.share.copyLink",
                })}
                onCopy={() =>
                  void copyText(
                    shareUrl,
                    "settings.requestsBookings.share.linkCopied",
                  )
                }
              />
            </div>

            <div className="border-t border-[#E5E7EB]" />

            <div className="flex flex-col gap-2">
              <p className="m-0 text-xs leading-relaxed text-[#6B7280]">
                {intl.formatMessage({
                  id: "settings.requestsBookings.shareLinksEmbedHint",
                })}
              </p>
              <ShareCopyField
                value={embedCode}
                ariaLabel={intl.formatMessage({
                  id: "settings.requestsBookings.share.embedAria",
                })}
                copyLabel={intl.formatMessage({
                  id: "settings.requestsBookings.share.copyCode",
                })}
                onCopy={() =>
                  void copyText(
                    embedCode,
                    "settings.requestsBookings.share.codeCopied",
                  )
                }
              />
            </div>
          </div>
        </SettingsAccordion>
      </div>
    </div>
  );
}

function ShareCopyField({
  value,
  ariaLabel,
  copyLabel,
  onCopy,
}: {
  value: string;
  ariaLabel: string;
  copyLabel: string;
  onCopy: () => void;
}) {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-[#D1D5DB] bg-white pe-1">
      <input
        readOnly
        value={value}
        placeholder="—"
        aria-label={ariaLabel}
        className="min-w-0 flex-1 truncate border-0 bg-transparent px-3 py-2.5 text-sm text-[#111827] outline-none"
      />
      <button
        type="button"
        onClick={onCopy}
        disabled={!value}
        aria-label={copyLabel}
        title={copyLabel}
        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] disabled:cursor-not-allowed disabled:opacity-40"
      >
        <HiOutlineClipboardDocument className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}

function formatIntervalLabel(
  intl: ReturnType<typeof useIntl>,
  minutes: BookingIntervalMinutes,
): string {
  if (minutes === 30) {
    return intl.formatMessage({ id: "settings.requestsBookings.buffer30min" });
  }
  if (minutes === 60) {
    return intl.formatMessage({ id: "settings.requestsBookings.buffer1hour" });
  }
  return intl.formatMessage(
    { id: "settings.requestsBookings.hoursCount" },
    { count: minutes / 60 },
  );
}

function SettingsToggleRow({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  hint?: ReactNode;
  checked: boolean;
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-start justify-between gap-3">
        <span className="text-sm font-semibold text-[#111827]">{label}</span>
        <div className="shrink-0 pt-0.5">
          <SyncfusionSwitch
            checked={checked}
            disabled={disabled}
            change={() => onChange?.(!checked)}
          />
        </div>
      </div>
      {hint ? (
        <div className="text-xs leading-relaxed text-[#6B7280]">{hint}</div>
      ) : null}
    </div>
  );
}

function SettingsAccordion({
  title,
  open,
  onToggle,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 border-0 bg-transparent px-3 py-3 text-start"
      >
        <span className="text-sm font-semibold text-[#111827]">{title}</span>
        <FiChevronDown
          size={18}
          className={`shrink-0 text-[#15803D] transition-transform ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden
        />
      </button>
      {open ? (
        <div className="border-t border-[#E5E7EB] px-3 py-3">{children}</div>
      ) : null}
    </div>
  );
}
