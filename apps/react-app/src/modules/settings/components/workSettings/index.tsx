import { useEffect, useMemo, useState } from "react";
import { useIntl, type IntlShape } from "react-intl";
import {
  HiChevronDown,
  HiChevronUp,
  HiOutlineCheckCircle,
} from "react-icons/hi2";
import { toast } from "react-toastify";
import {
  FieldErrorMessage,
  SyncfusionButton,
  SyncfusionCheckbox,
  SyncfusionInput,
  SyncfusionSelect,
  SyncfusionSwitch,
} from "@jadwalh-field/ui";
import { useMediaQuery } from "usehooks-ts";
import { useGetAllTeamMembers } from "@/services/team-service";
import {
  ARRIVAL_WINDOW_STYLE_API,
  defaultWorkSettingsApiData,
  sanitizeInvoiceSubjectInput,
  useGetWorkSettings,
  useUpdateWorkSettings,
  type WorkSettingsApiData,
} from "@/services/work-settings-service";
import { PaymentTermsSection } from "./PaymentTermsSection";
import { WorkSettingsSkeleton } from "./WorkSettingsSkeleton";

const QUOTES_REMINDER_OPTIONS = [
  "none",
  "15m",
  "30m",
  "1h",
  "2h",
  "3h",
  "4h",
] as const;

type QuoteReminderOption = (typeof QUOTES_REMINDER_OPTIONS)[number];

/** Stored on `jobs.arrival_window_value` to match API examples. */
const REMINDER_VALUE_BY_OPTION: Record<QuoteReminderOption, string> = {
  none: "None",
  "15m": "15m",
  "30m": "30m",
  "1h": "1h",
  "2h": "2h",
  "3h": "3h",
  "4h": "4h",
};

function reminderOptionFromJobs(
  jobs: WorkSettingsApiData["jobs"],
): QuoteReminderOption {
  const k = jobs.arrival_window_key;
  if (k >= 0 && k < QUOTES_REMINDER_OPTIONS.length) {
    return QUOTES_REMINDER_OPTIONS[k]!;
  }
  return "none";
}

function patchJobsReminder(
  jobs: WorkSettingsApiData["jobs"],
  option: QuoteReminderOption,
): WorkSettingsApiData["jobs"] {
  const idx = QUOTES_REMINDER_OPTIONS.indexOf(option);
  return {
    ...jobs,
    arrival_window_key: idx >= 0 ? idx : 0,
    arrival_window_value: REMINDER_VALUE_BY_OPTION[option],
  };
}

function arrivalStyleFromJobs(
  jobs: WorkSettingsApiData["jobs"],
): "add" | "center" {
  const key = Number(jobs.arrival_window_style_key);
  if (key === ARRIVAL_WINDOW_STYLE_API.beforeStart) return "center";
  if (key === ARRIVAL_WINDOW_STYLE_API.afterStart) return "add";

  const v = (jobs.arrival_window_style_value ?? "").toLowerCase();
  if (v.includes("center")) return "center";
  if (v.includes("قبل") || v.includes("before")) return "center";
  return "add";
}

function patchJobsArrivalStyle(
  jobs: WorkSettingsApiData["jobs"],
  style: "add" | "center",
): WorkSettingsApiData["jobs"] {
  if (style === "center") {
    return {
      ...jobs,
      arrival_window_style_key: 1,
      arrival_window_style_value: "Center window on start time",
    };
  }
  return {
    ...jobs,
    arrival_window_style_key: 0,
    arrival_window_style_value: "Add window after",
  };
}

function resolveQuotesReminderDaysError(
  enabled: boolean,
  touched: boolean,
  raw: string,
  formatMessage: IntlShape["formatMessage"],
): string | null {
  if (!enabled || !touched) return null;
  const trimmed = raw.trim();
  if (trimmed === "") {
    return formatMessage({
      id: "settings.workSettings.paymentTerms.daysRequired",
    });
  }
  const parsed = Number.parseInt(trimmed, 10);
  if (Number.isNaN(parsed)) {
    return formatMessage({
      id: "settings.workSettings.paymentTerms.daysInvalid",
    });
  }
  if (parsed < 1) {
    return formatMessage({
      id: "settings.workSettings.paymentTerms.daysMin1",
    });
  }
  if (parsed > 365) {
    return formatMessage({
      id: "settings.workSettings.paymentTerms.daysMax365",
    });
  }
  return null;
}

function isValidQuotesReminderDays(raw: string): boolean {
  const trimmed = raw.trim();
  if (trimmed === "") return false;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isFinite(parsed) && parsed >= 1 && parsed <= 365;
}

interface User {
  id: number;
  name: string;
}

function WorkSettingsCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border-[0.5px] border-[#3C3C434A] bg-white shadow-none">
      {children}
    </div>
  );
}

function QuotesReminderPills({
  value,
  onChange,
  getLabel,
  ariaLabel,
}: {
  value: QuoteReminderOption;
  onChange: (v: QuoteReminderOption) => void;
  getLabel: (option: QuoteReminderOption) => string;
  ariaLabel: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="flex flex-wrap gap-2"
    >
      {QUOTES_REMINDER_OPTIONS.map((option) => {
        const selected = value === option;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option)}
            className={`inline-flex bg-white text-[#374151] min-h-[38px] items-center justify-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-sm font-medium ${
              selected
                ? "border-[#4F46E5] shadow-sm"
                : "border-[#D1D5DB] hover:bg-[#FAFAFA]"
            }`}
          >
            <span>{getLabel(option)}</span>
            {selected ? (
              <HiOutlineCheckCircle
                className="h-4 w-4 shrink-0 text-[#0D2B46]"
                aria-hidden
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function ArrivalWindowRadioGroup({
  value,
  onChange,
  ariaLabel,
  options,
  disabled = false,
}: {
  value: "add" | "center";
  onChange: (v: "add" | "center") => void;
  ariaLabel: string;
  options: Array<{
    id: "add" | "center";
    title: string;
    example: string;
  }>;
  disabled?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      aria-disabled={disabled}
      className={`flex flex-col gap-2 ${disabled ? "opacity-50" : ""}`}
    >
      {options.map((opt) => {
        const selected = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => {
              if (disabled) return;
              onChange(opt.id);
            }}
            className="flex w-full cursor-pointer items-start gap-2 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:ring-offset-2"
          >
            <span
              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
                selected
                  ? "border-[#4F46E5] bg-[#4F46E5]"
                  : "border-[#D1D5DB] bg-white"
              }`}
              aria-hidden
            >
              {selected ? (
                <span className="h-2 w-2 bg-white  rounded-full" />
              ) : null}
            </span>
            <span className="min-w-0 flex flex-col gap-1">
              <span className="block text-sm font-normal text-[#111827]">
                {opt.title}
              </span>
              <span className=" block text-xs leading-snug text-[#6B7280]">
                {opt.example}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function WorkSettings() {
  const intl = useIntl();
  const { formatMessage, locale } = intl;
  const isRTL = locale === "ar";
  const isMobile = useMediaQuery("(max-width: 1000px)");

  // const [quotesReminderEnabled, setQuotesReminderEnabled] = useState(false);
  // const [quotesReminderRecipient, setQuotesReminderRecipient] =
  //   useState("placeholder");
  // const [chemicalTrackingEnabled, setChemicalTrackingEnabled] = useState(false);

  const [workForm, setWorkForm] = useState<WorkSettingsApiData>(
    defaultWorkSettingsApiData(),
  );
  const [visitTitleVarsExpanded, setVisitTitleVarsExpanded] = useState(false);
  const [visitTitleError, setVisitTitleError] = useState(false);
  const [quotesReminderDaysInput, setQuotesReminderDaysInput] = useState("3");
  const [quotesReminderDaysTouched, setQuotesReminderDaysTouched] =
    useState(false);

  const { data: teamMembersFromApi } = useGetAllTeamMembers({ enabled: true });

  const {
    data: workSettingsData,
    isPending: isWorkSettingsPending,
    isError: isWorkSettingsError,
    refetch: refetchWorkSettings,
  } = useGetWorkSettings();

  const { mutate: saveWorkSettings, isPending: isSavePending } =
    useUpdateWorkSettings();

  const handleInvoiceSubjectInput = (raw: string) => {
    const cleaned = sanitizeInvoiceSubjectInput(raw);
    setWorkForm((prev) => ({
      ...prev,
      invoices: {
        ...prev.invoices,
        invoice_subject: cleaned,
      },
    }));
  };

  useEffect(() => {
    if (workSettingsData != null) {
      setWorkForm({
        ...workSettingsData,
        invoices: {
          ...workSettingsData.invoices,
          invoice_subject: sanitizeInvoiceSubjectInput(
            workSettingsData.invoices.invoice_subject,
          ),
        },
      });
      setQuotesReminderDaysInput(
        String(workSettingsData.quotes.quotes_reminder_days),
      );
      setQuotesReminderDaysTouched(false);
      setVisitTitleError(false);
    }
  }, [workSettingsData]);

  const quotesReminderDaysError = useMemo(
    () =>
      resolveQuotesReminderDaysError(
        workForm.quotes.has_quotes_reminder === 1,
        quotesReminderDaysTouched,
        quotesReminderDaysInput,
        formatMessage,
      ),
    [
      formatMessage,
      quotesReminderDaysInput,
      quotesReminderDaysTouched,
      workForm.quotes.has_quotes_reminder,
    ],
  );

  const handleSavePage = () => {
    const visitTitle = workForm.jobs.calendar_visit_title?.trim() ?? "";
    if (!visitTitle) {
      setVisitTitleError(true);
      toast.error(
        formatMessage({ id: "settings.workSettings.visitTitleRequired" }),
      );
      return;
    }
    setVisitTitleError(false);

    if (workForm.quotes.has_quotes_reminder === 1) {
      setQuotesReminderDaysTouched(true);
      if (!isValidQuotesReminderDays(quotesReminderDaysInput)) {
        toast.error(
          formatMessage({
            id: "settings.workSettings.quotesReminderDaysInvalid",
          }),
        );
        return;
      }
    }

    const payload: WorkSettingsApiData = {
      ...workForm,
      ...(workForm.quotes.has_quotes_reminder === 1
        ? {
            quotes: {
              ...workForm.quotes,
              quotes_reminder_days: Number.parseInt(
                quotesReminderDaysInput.trim(),
                10,
              ),
            },
          }
        : {}),
    };

    saveWorkSettings(payload);
  };

  if (isWorkSettingsPending && !workSettingsData) {
    return <WorkSettingsSkeleton />;
  }

  if (isWorkSettingsError) {
    return (
      <div
        className={`work-settings-root flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-6 ${isMobile ? "w-full" : "w-[630px] max-w-[630px]"}`}
      >
        <p className="text-sm font-medium text-red-800">
          {formatMessage({ id: "settings.workSettings.loadFailed" })}
        </p>
        <SyncfusionButton
          variant="outline"
          onClick={() => refetchWorkSettings()}
        >
          {formatMessage({ id: "settings.workSettings.retry" })}
        </SyncfusionButton>
      </div>
    );
  }

  const quotes = workForm.quotes;
  const jobs = workForm.jobs;
  const invoices = workForm.invoices;
  const statements = workForm.statements;
  const billingHistorySortKey =
    statements.billing_history_sort_key === 1 ? 1 : 0;

  return (
    <form
      id="work-settings-form"
      className={`work-settings-root flex flex-col gap-5 ${isMobile ? "w-full" : "w-[630px] max-w-[630px]"}`}
      onSubmit={(e) => {
        e.preventDefault();
        if (isSavePending) return;
        handleSavePage();
      }}
    >
      <WorkSettingsCard>
        <h2 className="rounded-t-lg h-[52px] flex items-center border-b border-[#3C3C434A] bg-[#F9FAFB] px-4 py-3 pb-2 text-lg font-medium leading-tight text-[#111827]">
          {formatMessage({ id: "settings.workSettings.quotesSectionTitle" })}
        </h2>
        <div className="flex flex-col gap-4 p-4">
          <div>
            <h3 className="mb-2 text-sm font-medium text-[#111827]">
              {formatMessage({
                id: "settings.workSettings.quotesReminderSubheading",
              })}
            </h3>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <p className="min-w-0 flex-1 text-xs leading-relaxed text-[#374151]">
                {formatMessage({
                  id: "settings.workSettings.quotesReminderDescription",
                })}
              </p>
              <div className="shrink-0 pt-0.5 sm:ms-4">
                <SyncfusionSwitch
                  cssClass="work-settings-purple-switch"
                  checked={quotes.has_quotes_reminder === 1}
                  change={() =>
                    setWorkForm((prev) => {
                      const wasOn = prev.quotes.has_quotes_reminder === 1;
                      const nextHas = wasOn ? 0 : 1;
                      let days = prev.quotes.quotes_reminder_days;
                      if (
                        nextHas === 1 &&
                        (!Number.isFinite(days) || days < 1 || days > 365)
                      ) {
                        days = 3;
                      }
                      if (nextHas === 1) {
                        setQuotesReminderDaysInput(String(days));
                        setQuotesReminderDaysTouched(false);
                      }
                      return {
                        ...prev,
                        quotes: {
                          has_quotes_reminder: nextHas,
                          quotes_reminder_days: days,
                        },
                      };
                    })
                  }
                />
              </div>
            </div>
          </div>
          <div className="w-full sm:max-w-[280px]">
            <div className="flex flex-col gap-1">
              <div className="flex w-full items-center gap-2">
                <div className="min-w-0 flex-1">
                  <SyncfusionInput
                    type="number"
                    placeholder={formatMessage({
                      id: "settings.workSettings.quotesReminderDays",
                    })}
                    value={quotesReminderDaysInput}
                    disabled={quotes.has_quotes_reminder !== 1}
                    error={Boolean(quotesReminderDaysError)}
                    change={(e: { value?: string }) => {
                      if (quotes.has_quotes_reminder !== 1) return;
                      const raw = e.value != null ? String(e.value) : "";
                      setQuotesReminderDaysInput(raw);
                      setQuotesReminderDaysTouched(true);
                      const trimmed = raw.trim();
                      if (trimmed === "") return;
                      const parsed = Number.parseInt(trimmed, 10);
                      if (Number.isFinite(parsed) && !Number.isNaN(parsed)) {
                        setWorkForm((prev) => ({
                          ...prev,
                          quotes: {
                            ...prev.quotes,
                            quotes_reminder_days: parsed,
                          },
                        }));
                      }
                    }}
                    floatLabelType="Never"
                  />
                </div>
                <span className="shrink-0 text-sm leading-5 text-[#6B7280]">
                  {formatMessage({
                    id: "settings.workSettings.paymentTerms.daysSuffix",
                  })}
                </span>
              </div>
              {quotesReminderDaysError ? (
                <FieldErrorMessage
                  message={quotesReminderDaysError}
                  className="mt-0.5"
                />
              ) : null}
            </div>
          </div>
        </div>
      </WorkSettingsCard>
      <WorkSettingsCard>
        <h2 className="px-4 py-3 h-[52px] flex items-center rounded-t-lg bg-[#F9FAFB] text-lg font-medium leading-tight text-[#111827] border-b border-[#3C3C434A] pb-2">
          {formatMessage({ id: "settings.workSettings.jobs" })}
        </h2>
        <div className="flex flex-col gap-4">
          <section className="p-4 border-b border-[#E5E7EB]">
            <h3 className="text-sm font-medium text-[#111827]">
              {formatMessage({
                id: "settings.workSettings.defaultArrivalWindow",
              })}
            </h3>
            <div className="mt-2">
              <QuotesReminderPills
                ariaLabel={formatMessage({
                  id: "settings.workSettings.defaultArrivalWindow",
                })}
                value={reminderOptionFromJobs(jobs)}
                onChange={(option) =>
                  setWorkForm((prev) => ({
                    ...prev,
                    jobs: patchJobsReminder(prev.jobs, option),
                  }))
                }
                getLabel={(option) =>
                  formatMessage({
                    id: `settings.workSettings.reminderOptions.${option}`,
                  })
                }
              />
            </div>
          </section>

          <section className="p-4 pt-0 border-b border-[#E5E7EB]">
            <h3 className="text-sm font-medium text-[#111827] mb-2">
              {formatMessage({
                id: "settings.workSettings.arrivalWindowStyle",
              })}
            </h3>
            <ArrivalWindowRadioGroup
              ariaLabel={formatMessage({
                id: "settings.workSettings.arrivalWindowStyle",
              })}
              disabled={reminderOptionFromJobs(jobs) === "none"}
              value={arrivalStyleFromJobs(jobs)}
              onChange={(style) =>
                setWorkForm((prev) => ({
                  ...prev,
                  jobs: patchJobsArrivalStyle(prev.jobs, style),
                }))
              }
              options={[
                {
                  id: "add",
                  title: formatMessage({
                    id: "settings.workSettings.arrivalWindowOptions.add",
                  }),
                  example: formatMessage({
                    id: "settings.workSettings.arrivalWindowExamples.add",
                  }),
                },
                {
                  id: "center",
                  title: formatMessage({
                    id: "settings.workSettings.arrivalWindowOptions.center",
                  }),
                  example: formatMessage({
                    id: "settings.workSettings.arrivalWindowExamples.center",
                  }),
                },
              ]}
            />
          </section>

          <section className="border-b border-[#E5E7EB] p-4 pt-0">
            <h3 className="mb-2 text-sm font-medium text-[#111827]">
              {formatMessage({ id: "settings.workSettings.visitTitles" })}
            </h3>
            <p className="text-xs font-medium leading-relaxed text-[#374151]">
              {formatMessage({
                id: "settings.workSettings.visitTitlesDescription",
              })}
            </p>
            <div
              className="mt-3 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-950"
              role="status"
            >
              <span
                className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[11px] font-bold text-white"
                aria-hidden
              >
                !
              </span>
              <span className="min-w-0 font-medium">
                {formatMessage({
                  id: "settings.workSettings.visitTitlesWarning",
                })}
              </span>
            </div>
            <div className="mt-2 w-full">
              <SyncfusionInput
                value={jobs.calendar_visit_title}
                maxLength={500}
                error={visitTitleError}
                change={(e: { value?: string }) => {
                  const next = (e.value ?? "").slice(0, 500);
                  setVisitTitleError(false);
                  setWorkForm((prev) => ({
                    ...prev,
                    jobs: {
                      ...prev.jobs,
                      calendar_visit_title: next,
                    },
                  }));
                }}
                floatLabelType="Never"
              />
            </div>
          </section>

          <section className="border-b border-[#E5E7EB] p-4 pt-0">
            <h3 className="mb-2 text-sm font-medium text-[#111827]">
              {formatMessage({
                id: "settings.workSettings.visitTitleParamsTitle",
              })}
            </h3>
            <button
              type="button"
              className="flex w-full items-center justify-between gap-2 rounded-md py-1 text-start outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:ring-offset-2"
              aria-expanded={visitTitleVarsExpanded}
              onClick={() => setVisitTitleVarsExpanded((v) => !v)}
            >
              <span className="text-sm font-medium text-[#111827]">
                {formatMessage({
                  id: "settings.workSettings.customVisitTitleVariables",
                })}
              </span>
              {visitTitleVarsExpanded ? (
                <HiChevronUp
                  className="h-5 w-5 shrink-0 text-[#6B7280]"
                  aria-hidden
                />
              ) : (
                <HiChevronDown
                  className="h-5 w-5 shrink-0 text-[#6B7280]"
                  aria-hidden
                />
              )}
            </button>
            {visitTitleVarsExpanded ? (
              <div className="mt-3 flex flex-col gap-3">
                <p className="text-xs leading-relaxed text-[#374151]">
                  {formatMessage({
                    id: "settings.workSettings.visitTitleParamsIntro",
                  })}
                </p>
                <p className="text-xs font-medium text-[#6B7280]">
                  {formatMessage({
                    id: "settings.workSettings.visitTitleParamsTableCaption",
                  })}
                </p>
                <div className="overflow-hidden rounded-lg border border-[#E5E7EB]">
                  <div className="grid grid-cols-2 gap-0 bg-[#F9FAFB] sm:grid-cols-2">
                    <div className="border-b border-[#E5E7EB] px-4 py-2.5 text-xs font-medium uppercase tracking-wide text-[#6B7280] sm:border-e sm:border-b-0">
                      {formatMessage({ id: "settings.workSettings.variable" })}
                    </div>
                    <div className="px-4 py-2.5 text-xs font-medium uppercase tracking-wide text-[#6B7280]">
                      {formatMessage({ id: "settings.workSettings.output" })}
                    </div>
                  </div>
                  {jobs.custom_visit_title_templates.map((row, index) => (
                    <div
                      key={`${row.value}-${index}`}
                      className="grid grid-cols-2 border-t border-[#E5E7EB] text-sm text-[#374151] sm:grid-cols-2 sm:min-h-[34px]"
                    >
                      <div className="truncate border-b border-[#E5E7EB] px-4 py-2 font-mono text-sm leading-5 sm:border-e sm:border-b-0">
                        {row.value}
                      </div>
                      <div className="truncate px-4 py-2 text-sm leading-5">
                        {row.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </section>
        </div>
      </WorkSettingsCard>

      <WorkSettingsCard>
        <h2 className="px-4 py-3 h-[52px] flex items-center rounded-t-lg bg-[#F9FAFB] text-lg font-medium leading-tight text-[#111827] border-b border-[#3C3C434A] pb-2">
          {formatMessage({ id: "settings.workSettings.invoices" })}
        </h2>

        <div className="flex flex-col gap-4">
          <section className="flex flex-col gap-2 border-b border-[#E5E7EB] p-4">
            <h3 className="text-sm font-medium text-[#111827]">
              {formatMessage({
                id: "settings.workSettings.defaultInvoiceSubject",
              })}
            </h3>
            <div className="w-full">
              <SyncfusionInput
                value={invoices.invoice_subject}
                maxLength={100}
                input={(e: { value?: string }) =>
                  handleInvoiceSubjectInput(e.value ?? "")
                }
                change={(e: { value?: string }) =>
                  handleInvoiceSubjectInput(e.value ?? "")
                }
                floatLabelType="Never"
              />
            </div>
            <div>
              <SyncfusionCheckbox
                checked={invoices.use_quote_or_job_title === 1}
                change={(checked) =>
                  setWorkForm((prev) => ({
                    ...prev,
                    invoices: {
                      ...prev.invoices,
                      use_quote_or_job_title: checked ? 1 : 0,
                    },
                  }))
                }
                label={formatMessage({
                  id: "settings.workSettings.useQuoteAsJobTitle",
                })}
                enableRtl={isRTL}
              />
            </div>
          </section>

          <section className="border-b border-[#E5E7EB] p-4 pt-0">
            <PaymentTermsSection
              isRTL={isRTL}
              terms={invoices.payment_terms}
              onTermsChange={(rows) =>
                setWorkForm((prev) => ({
                  ...prev,
                  invoices: {
                    ...prev.invoices,
                    payment_terms: rows,
                  },
                }))
              }
              defaultResidentialId={invoices.default_residential_term_id}
              onDefaultResidentialIdChange={(id) =>
                setWorkForm((prev) => ({
                  ...prev,
                  invoices: {
                    ...prev.invoices,
                    default_residential_term_id: id,
                  },
                }))
              }
              defaultCommercialId={invoices.default_commercial_term_id}
              onDefaultCommercialIdChange={(id) =>
                setWorkForm((prev) => ({
                  ...prev,
                  invoices: {
                    ...prev.invoices,
                    default_commercial_term_id: id,
                  },
                }))
              }
            />
          </section>
        </div>
      </WorkSettingsCard>

      <WorkSettingsCard>
        <h2 className="rounded-t-lg h-[52px] flex items-center border-b border-[#3C3C434A] bg-[#F9FAFB] px-4 py-3 text-lg font-medium leading-tight text-[#111827]">
          {formatMessage({ id: "settings.workSettings.invoiceReminders" })}
        </h2>
        <div className="flex flex-col gap-3 p-4 border-b border-[#E5E7EB]">
          <p className="text-xs leading-relaxed text-[#374151]">
            {formatMessage({
              id: "settings.workSettings.invoiceRemindersDescription",
            })}
          </p>
          <SyncfusionCheckbox
            checked={invoices.reassign_incomplete_invoice_reminders === 1}
            change={(checked) =>
              setWorkForm((prev) => ({
                ...prev,
                invoices: {
                  ...prev.invoices,
                  reassign_incomplete_invoice_reminders: checked ? 1 : 0,
                },
              }))
            }
            label={formatMessage({
              id: "settings.workSettings.reassignIncompleteInvoiceReminders",
            })}
            enableRtl={isRTL}
          />
        </div>
        <div className="flex flex-col gap-3" >
          <h2 className="px-4 py-3 text-lg font-medium leading-tight text-[#111827]">
            {formatMessage({ id: "settings.workSettings.assignedTo" })}
          </h2>
          <div className="p-4 pt-0">
            <div className="flex flex-col gap-2">
              {teamMembersFromApi?.map((user: User) => (
                <SyncfusionCheckbox
                  key={user.id}
                  checked={invoices.assigned_user_ids.includes(user.id)}
                  change={(checked) =>
                    setWorkForm((prev) => {
                      const ids = prev.invoices.assigned_user_ids;
                      const nextIds = checked
                        ? [...new Set([...ids, user.id])]
                        : ids.filter((id) => id !== user.id);
                      return {
                        ...prev,
                        invoices: {
                          ...prev.invoices,
                          assigned_user_ids: nextIds,
                        },
                      };
                    })
                  }
                  label={user.name}
                  enableRtl={isRTL}
                />
              ))}
            </div>
          </div>
        </div>
      </WorkSettingsCard>

      {/* Statements */}
      <WorkSettingsCard>
        <h2 className="text-lg h-[52px] flex items-center rounded-t-lg px-4 py-3 font-medium border-b border-[#3C3C434A] bg-[#F9FAFB] leading-tight text-[#111827]">
          {formatMessage({ id: "settings.workSettings.statements" })}
        </h2>

        <div className="p-4 space-y-4">
          <section>
            <h3 className="text-sm font-medium text-[#374151]">
              {formatMessage({
                id: "settings.workSettings.sortOrderBillingHistory",
              })}
            </h3>
            <div className="mt-1 w-full">
              <SyncfusionSelect
                dataSource={[
                  {
                    text: formatMessage({
                      id: "settings.workSettings.reminderOptions.newestFirst",
                    }),
                    value: 0,
                  },
                  {
                    text: formatMessage({
                      id: "settings.workSettings.reminderOptions.oldestFirst",
                    }),
                    value: 1,
                  },
                ]}
                fields={{ text: "text", value: "value" }}
                value={billingHistorySortKey}
                change={(e: { value?: number | string }) => {
                  const raw = e.value;
                  const key = raw === 1 || raw === "1" ? 1 : 0;
                  setWorkForm((prev) => ({
                    ...prev,
                    statements: {
                      ...prev.statements,
                      billing_history_sort_key: key,
                      billing_history_sort_value:
                        key === 1
                          ? formatMessage({
                              id: "settings.workSettings.reminderOptions.oldestFirst",
                            })
                          : formatMessage({
                              id: "settings.workSettings.reminderOptions.newestFirst",
                            }),
                    },
                  }));
                }}
                floatLabelType="Never"
              />
            </div>
          </section>

          <section>
            <h3 className="text-sm font-medium text-[#374151]">
              {formatMessage({
                id: "settings.workSettings.contractDisclaimer",
              })}
            </h3>
            <p className="my-1 text-xs leading-relaxed text-[#374151]">
              {formatMessage({
                id: "settings.workSettings.contractDisclaimerHint",
              })}
            </p>
            <textarea
              value={statements.contract_disclaimer}
              maxLength={500}
              onChange={(e) => {
                const next = e.target.value.slice(0, 500);
                setWorkForm((prev) => ({
                  ...prev,
                  statements: {
                    ...prev.statements,
                    contract_disclaimer: next,
                  },
                }));
              }}
              rows={6}
              className="box-border min-h-[132px] w-full resize-y rounded-lg border border-[#D1D5DB] bg-white p-3 text-sm leading-relaxed text-[#111827] outline-none transition-colors placeholder:text-[#9CA3AF] focus:border-[#9CA3AF]"
              placeholder=""
            />
          </section>
        </div>
      </WorkSettingsCard>
    </form>
  );
}
