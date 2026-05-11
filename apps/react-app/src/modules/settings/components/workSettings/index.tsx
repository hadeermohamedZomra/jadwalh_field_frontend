import { useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { HiOutlineCheckCircle } from "react-icons/hi2";
import { FiLoader } from "react-icons/fi";
import {
  SyncfusionButton,
  SyncfusionCheckbox,
  SyncfusionInput,
  SyncfusionSelect,
  SyncfusionSwitch,
} from "@jadwalh-field/ui";
import { useMediaQuery } from "usehooks-ts";
import { useGetAllTeamMembers } from "@/services/team-service";
import {
  useGetWorkSettings,
  useUpdateWorkSettings,
} from "@/services/work-settings-service";
import { PaymentTermsSection } from "./PaymentTermsSection";
import type { PaymentTermRow } from "./paymentTermModel";
import { DEFAULT_PAYMENT_TERMS } from "./paymentTermModel";

const QUOTES_REMINDER_OPTIONS = [
  "none",
  "15m",
  "30m",
  "1h",
  "2h",
  "3h",
  "4h",
] as const;

interface User {
  id: number;
  name: string;
}
type QuoteReminderOption = (typeof QUOTES_REMINDER_OPTIONS)[number];

const VISIT_TITLE_VARIABLE_KEYS = [
  {
    variable: "{{CLIENT_NAME}}",
    outputId: "settings.workSettings.variableOutput.clientName",
  },
  {
    variable: "{{CLIENT_LAST_NAME}}",
    outputId: "settings.workSettings.variableOutput.clientLastName",
  },
  {
    variable: "{{JOB_NUMBER}}",
    outputId: "settings.workSettings.variableOutput.jobNumber",
  },
  {
    variable: "{{JOB_TITLE}}",
    outputId: "settings.workSettings.variableOutput.jobTitle",
  },
] as const;

function WorkSettingsCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-lg border-[0.5px] border-[#3C3C434A] bg-white shadow-none">
      {children}
    </div>
  );
}

/** Horizontal pill “tags”: selected = solid purple, white label, checkmark; unselected = white + thin gray border. */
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
            className={`inline-flex bg-white text-[#374151] min-h-[38px] items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              selected
                ? "border-[2px] border-[#4F46E5]  shadow-sm"
                : "border border-[#D1D5DB]  hover:bg-[#FAFAFA]"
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

/** Custom radio: purple filled circle + white check when selected; light gray ring when not. */
function ArrivalWindowRadioGroup({
  value,
  onChange,
  ariaLabel,
  options,
}: {
  value: "add" | "center";
  onChange: (v: "add" | "center") => void;
  ariaLabel: string;
  options: Array<{
    id: "add" | "center";
    title: string;
    example: string;
  }>;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="flex flex-col gap-2"
    >
      {options.map((opt) => {
        const selected = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(opt.id)}
            className="flex w-full cursor-pointer items-start gap-2 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5] focus-visible:ring-offset-2"
          >
            <span
              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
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
              <HiOutlineCheckCircle
                className="h-[15px] w-[15px] shrink-0 text-[#0D2B46]"
                aria-hidden
              />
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

  const [quotesReminderEnabled, setQuotesReminderEnabled] = useState(true);
  const [quotesReminderRecipient, setQuotesReminderRecipient] =
    useState("placeholder");
  const [quotesReminderWindow, setQuotesReminderWindow] =
    useState<QuoteReminderOption>("none");
  const [arrivalWindowStyle, setArrivalWindowStyle] = useState<
    "add" | "center"
  >("add");
  const [assignedUsers, setAssignedUsers] = useState<Record<number, boolean>>(
    {},
  );
  const [quoteInvoiceSort, setQuoteInvoiceSort] = useState("newest-first");
  const [billingHistorySort, setBillingHistorySort] = useState("newest-first");
  const [quoteAsJobTitle, setQuoteAsJobTitle] = useState(false);
  const [reassignInvoiceReminders, setReassignInvoiceReminders] =
    useState(true);
  const [chemicalTrackingEnabled, setChemicalTrackingEnabled] = useState(true);
  const [visitTitle, setVisitTitle] = useState(
    "{{CLIENT_NAME}} - {{JOB_TITLE}}",
  );
  const [contractDisclaimer, setContractDisclaimer] = useState("");
  const [paymentTerms, setPaymentTerms] = useState<PaymentTermRow[]>(
    DEFAULT_PAYMENT_TERMS,
  );
  const [defaultResidentialId, setDefaultResidentialId] = useState("pt-net-30");
  const [defaultCommercialId, setDefaultCommercialId] = useState("pt-net-30");

  const newestFirstDataSource = [
    {
      value: "newest-first",
      text: formatMessage({
        id: "settings.workSettings.reminderOptions.newestFirst",
      }),
    },
  ];

  const placeholderDataSource = [
    {
      value: "placeholder",
      text: formatMessage({ id: "settings.workSettings.placeholder" }),
    },
  ];

  const { data: teamMembersFromApi } = useGetAllTeamMembers({ enabled: true });

  const teamMemberIds = useMemo(
    () => (teamMembersFromApi ?? []).map((u: User) => u.id),
    [teamMembersFromApi],
  );

  const {
    data: workSettingsData,
    isPending: isWorkSettingsPending,
    isError: isWorkSettingsError,
    refetch: refetchWorkSettings,
  } = useGetWorkSettings();

  const { mutate: saveWorkSettings, isPending: isSavePending } =
    useUpdateWorkSettings();

  useEffect(() => {
    if (!workSettingsData) return;
    setQuotesReminderEnabled(workSettingsData.quotesReminderEnabled);
    setQuotesReminderRecipient(workSettingsData.quotesReminderRecipient);
    setQuotesReminderWindow(workSettingsData.quotesReminderWindow);
    setArrivalWindowStyle(workSettingsData.arrivalWindowStyle);
    setVisitTitle(workSettingsData.visitTitle);
    setQuoteInvoiceSort(workSettingsData.quoteInvoiceSort);
    setBillingHistorySort(workSettingsData.billingHistorySort);
    setQuoteAsJobTitle(workSettingsData.quoteAsJobTitle);
    setReassignInvoiceReminders(workSettingsData.reassignInvoiceReminders);
    setChemicalTrackingEnabled(workSettingsData.chemicalTrackingEnabled);
    setAssignedUsers({ ...workSettingsData.assignedUsers });
    setPaymentTerms(workSettingsData.paymentTerms);
    setDefaultResidentialId(workSettingsData.defaultResidentialId);
    setDefaultCommercialId(workSettingsData.defaultCommercialId);
    setContractDisclaimer(workSettingsData.contractDisclaimer);
  }, [workSettingsData]);

  const handleSavePage = () => {
    saveWorkSettings({
      quotesReminderEnabled,
      quotesReminderRecipient,
      quotesReminderWindow,
      arrivalWindowStyle,
      visitTitle,
      quoteInvoiceSort,
      billingHistorySort,
      quoteAsJobTitle,
      reassignInvoiceReminders,
      chemicalTrackingEnabled,
      assignedUsers,
      paymentTerms,
      defaultResidentialId,
      defaultCommercialId,
      contractDisclaimer,
    });
  };

  if (isWorkSettingsPending && !workSettingsData) {
    return (
      <div
        className={`work-settings-root flex min-h-[200px] items-center justify-center text-[#6B7280] ${isMobile ? "w-full" : "w-[630px] max-w-[630px]"}`}
      >
        <FiLoader className="h-8 w-8 animate-spin" aria-hidden />
      </div>
    );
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

  return (
    <div
      className={`work-settings-root flex flex-col gap-5 ${isMobile ? "w-full" : "w-[630px] max-w-[630px]"}`}
    >
      {/* 1 — Quotes reminder */}
      <WorkSettingsCard>
        <div className="p-4 pb-2 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex flex-col gap-2">
            <h2 className="text-sm font-medium text-[#111827]">
              {formatMessage({ id: "settings.workSettings.quotesReminder" })}
            </h2>
            <p className="text-xs leading-relaxed text-[#374151]">
              {formatMessage({
                id: "settings.workSettings.quotesReminderDescription",
              })}
            </p>
          </div>
          <div className="shrink-0 pt-0.5 sm:ml-4">
            <SyncfusionSwitch
              cssClass="work-settings-purple-switch"
              checked={quotesReminderEnabled}
              change={() => setQuotesReminderEnabled((prev) => !prev)}
            />
          </div>
        </div>
        <div className="px-4 pb-4 w-full sm:w-[240px]">
          <SyncfusionSelect
            dataSource={placeholderDataSource}
            fields={{ text: "text", value: "value" }}
            value={quotesReminderRecipient}
            change={(e: { value?: string }) =>
              setQuotesReminderRecipient(e.value ?? "placeholder")
            }
            floatLabelType="Never"
          />
        </div>
      </WorkSettingsCard>

      {/* 2 — Jobs */}
      <WorkSettingsCard>
        <h2 className="px-4 py-3 rounded-t-lg bg-[#F9FAFB] text-lg font-medium leading-tight text-[#111827] border-b border-[#3C3C434A] pb-2">
          {formatMessage({ id: "settings.workSettings.jobs" })}
        </h2>

        <div className="flex flex-col gap-4">
          <section className="p-4 border-b border-[#E5E7EB]">
            <h3 className="text-sm font-medium text-[#111827]">
              {formatMessage({ id: "settings.workSettings.quotesReminder" })}
            </h3>
            <div className="mt-2">
              <QuotesReminderPills
                ariaLabel={formatMessage({
                  id: "settings.workSettings.quotesReminder",
                })}
                value={quotesReminderWindow}
                onChange={setQuotesReminderWindow}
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
              value={arrivalWindowStyle}
              onChange={setArrivalWindowStyle}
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

          <section className="p-4 pt-0 border-b border-[#E5E7EB]">
            <h3 className="text-sm font-medium text-[#111827] mb-2">
              {formatMessage({ id: "settings.workSettings.visitTitles" })}
            </h3>
            <p className="text-xs font-medium leading-relaxed text-[#374151]">
              {formatMessage({
                id: "settings.workSettings.visitTitlesDescription",
              })}
            </p>
            <div className="w-full mt-1">
              <SyncfusionInput
                value={visitTitle}
                change={(e: { value?: string }) => setVisitTitle(e.value ?? "")}
                floatLabelType="Never"
              />
            </div>
          </section>

          <section className="p-4 pt-0 border-b border-[#E5E7EB]">
            <h3 className="text-sm font-medium text-[#111827] mb-2">
              {formatMessage({
                id: "settings.workSettings.customVisitTitleVariables",
              })}
            </h3>
            <div className="overflow-hidden rounded-lg border border-[#E5E7EB]">
              <div className="grid grid-cols-2 gap-0 bg-[#F9FAFB]">
                <div className=" px-4 py-2.5 text-xs font-medium uppercase tracking-wide leading-[18px] text-[#6B7280]">
                  {formatMessage({ id: "settings.workSettings.variable" })}
                </div>
                <div className=" px-4 py-2.5 text-xs font-medium uppercase tracking-wide leading-[18px] text-[#6B7280]">
                  {formatMessage({ id: "settings.workSettings.output" })}
                </div>
              </div>
              {VISIT_TITLE_VARIABLE_KEYS.map((row) => (
                <div
                  key={row.variable}
                  className={`grid grid-cols-2 text-sm text-[#374151] h-[34px]`}
                >
                  <div className="px-4 py-2 font-mono text-sm text-[#374151] leading-[20px]">
                    {row.variable}
                  </div>
                  <div className="px-4 py-2 text-sm text-[#374151] leading-[20px]">
                    {formatMessage({ id: row.outputId })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </WorkSettingsCard>

      {/* 3 — Invoices */}
      <WorkSettingsCard>
        <h2 className="px-4 py-3 rounded-t-lg bg-[#F9FAFB] text-lg font-medium leading-tight text-[#111827] border-b border-[#3C3C434A] pb-2">
          {formatMessage({ id: "settings.workSettings.invoices" })}
        </h2>

        <div className="flex flex-col gap-4">
          <section className="p-4 border-b border-[#E5E7EB] flex flex-col gap-2">
            <h3 className="text-sm font-medium text-[#111827]">
              {formatMessage({
                id: "settings.workSettings.quoteReminder",
              })}
            </h3>
            <div className="w-full">
              <SyncfusionSelect
                dataSource={newestFirstDataSource}
                label={formatMessage({
                  id: "settings.workSettings.forServicesRendered",
                })}
                fields={{ text: "text", value: "value" }}
                value={quoteInvoiceSort}
                change={(e: { value?: string }) =>
                  setQuoteInvoiceSort(e.value ?? "newest-first")
                }
                floatLabelType="Never"
              />
            </div>
            <div className="">
              <SyncfusionCheckbox
                checked={quoteAsJobTitle}
                change={(checked) => setQuoteAsJobTitle(checked)}
                label={formatMessage({
                  id: "settings.workSettings.useQuoteAsJobTitle",
                })}
                enableRtl={isRTL}
              />
            </div>
          </section>

          <section className="p-4 pt-0 border-b border-[#E5E7EB]">
            <PaymentTermsSection
              isRTL={isRTL}
              terms={paymentTerms}
              onTermsChange={setPaymentTerms}
              defaultResidentialId={defaultResidentialId}
              onDefaultResidentialIdChange={setDefaultResidentialId}
              defaultCommercialId={defaultCommercialId}
              onDefaultCommercialIdChange={setDefaultCommercialId}
            />
          </section>

          <section className="p-4 pt-0 border-b border-[#E5E7EB] flex flex-col gap-2">
            <h3 className="text-sm font-medium text-[#111827]">
              {formatMessage({ id: "settings.workSettings.invoiceReminders" })}
            </h3>
            <p className="text-xs leading-relaxed text-[#374151]">
              {formatMessage({
                id: "settings.workSettings.invoiceRemindersDescription",
              })}{" "}
              <span className="text-[#4F46E5] text-xs font-medium cursor-pointer">
                {formatMessage({
                  id: "settings.workSettings.invoiceRemindersDescriptionLink",
                })}
              </span>
            </p>
            <div className="">
              <SyncfusionCheckbox
                checked={reassignInvoiceReminders}
                change={(checked) => setReassignInvoiceReminders(checked)}
                label={formatMessage({
                  id: "settings.workSettings.reassignIncompleteInvoiceReminders",
                })}
                enableRtl={isRTL}
              />
            </div>
          </section>

          <section className="p-4 pt-0">
            <h3 className="text-sm font-medium text-[#111827]">
              {formatMessage({ id: "settings.workSettings.assignedTo" })}
            </h3>
            <div className="mt-2 flex flex-col gap-2">
              {teamMembersFromApi?.map((user: User) => (
                <SyncfusionCheckbox
                  key={user.id}
                  checked={assignedUsers[user.id]}
                  change={(checked) =>
                    setAssignedUsers((prev) => ({
                      ...prev,
                      [user.id]: checked,
                    }))
                  }
                  label={user.name}
                  enableRtl={isRTL}
                />
              ))}
            </div>
          </section>
        </div>
      </WorkSettingsCard>

      {/* 4 — Statements */}
      <WorkSettingsCard>
        <h2 className="text-lg px-4 py-3 font-medium border-b border-[#3C3C434A] bg-[#F9FAFB] leading-tight text-[#111827]">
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
                dataSource={newestFirstDataSource}
                fields={{ text: "text", value: "value" }}
                value={billingHistorySort}
                change={(e: { value?: string }) =>
                  setBillingHistorySort(e.value ?? "newest-first")
                }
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
              value={contractDisclaimer}
              onChange={(e) => setContractDisclaimer(e.target.value)}
              rows={6}
              className="box-border min-h-[132px] w-full resize-y rounded-lg border border-[#D1D5DB] bg-white p-3 text-sm leading-relaxed text-[#111827] outline-none transition-colors placeholder:text-[#9CA3AF] focus:border-[#9CA3AF]"
              placeholder=""
            />
          </section>
        </div>
      </WorkSettingsCard>

      {/* 5 — Chemical tracking */}
      <WorkSettingsCard>
        <div className="flex flex-col p-4 gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-[#111827]">
              {formatMessage({
                id: "settings.workSettings.chemicalTrackingTitle",
              })}
            </h2>
            <p className="text-xs leading-relaxed text-[#374151]">
              <span className="text-[#374151] text-xs font-normal">
                {formatMessage({
                  id: "settings.workSettings.chemicalTrackingDescription",
                })}
              </span>{" "}
              <span className="text-[#4F46E5] text-xs font-medium">
                {formatMessage({
                  id: "settings.workSettings.chemicalTrackingDescriptionLink",
                })}
              </span>
            </p>
          </div>
          <div className="shrink-0">
            <SyncfusionSwitch
              cssClass="work-settings-purple-switch"
              checked={chemicalTrackingEnabled}
              change={() => setChemicalTrackingEnabled((prev) => !prev)}
            />
          </div>
        </div>
      </WorkSettingsCard>

      <div className="flex justify-end gap-2 pt-1">
        <SyncfusionButton
          variant="primary"
          onClick={handleSavePage}
          disabled={isSavePending}
        >
          {formatMessage({ id: "settings.save" })}
        </SyncfusionButton>
      </div>
    </div>
  );
}
