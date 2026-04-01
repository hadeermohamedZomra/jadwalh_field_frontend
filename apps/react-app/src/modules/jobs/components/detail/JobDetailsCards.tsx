import { useState, type ReactNode } from "react";
import { useIntl } from "react-intl";
import type { IntlShape } from "react-intl";
import { toast } from "react-toastify";
import {
  HiOutlineDocumentText,
  HiOutlineEllipsisHorizontal,
  HiOutlineInformationCircle,
  HiOutlineCalendar,
  HiMiniPlus,
  HiOutlineClock,
} from "react-icons/hi2";
import { FiUser } from "react-icons/fi";
import { SyncfusionButton, DropdownMenu, StatusBadge } from "@jadwalh-field/ui";
import type { RequestDetail, ScheduleAssessment } from "@/modules/requests/types";
import type { Job } from "@/modules/jobs/types";

const ACCENT_TAB = "#5B4CF5";
/** : teal, yellow, pink, magenta, blue */
const DONUT_SEGMENTS = [
  { key: "total", color: "#14B8A6", labelKey: "jobs.detail.profitLegendTotal" },
  { key: "line", color: "#EAB308", labelKey: "jobs.detail.profitLegendLine" },
  { key: "labor", color: "#EC4899", labelKey: "jobs.detail.profitLegendLabor" },
  {
    key: "expenses",
    color: "#C026D3",
    labelKey: "jobs.detail.profitLegendExpenses",
  },
  { key: "profit", color: "#2563EB", labelKey: "jobs.detail.profitLegendProfit" },
];

function ProfitabilityDonutChart({
  marginPercent,
  label,
}: {
  marginPercent: string;
  label: string;
}) {
  const cx = 80;
  const cy = 80;
  /** Thin ring: stroke centered on this radius */
  const r = 50;
  const strokeWidth = 5;
  const segmentCount = DONUT_SEGMENTS.length;
  const gapDeg = 2;
  const sliceDeg = (360 - gapDeg * segmentCount) / segmentCount;
  const stepDeg = sliceDeg + gapDeg;
  const circumference = 2 * Math.PI * r;
  const dashLength = (sliceDeg / 360) * circumference;

  return (
    <div className="relative shrink-0 w-[152px] h-[152px]">
      <svg viewBox="0 0 160 160" className="h-full w-full" aria-hidden>
        {/* Neutral track — full thin ring */}
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="#EEF0F2"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        {DONUT_SEGMENTS.map((seg, i) => (
          <circle
            key={seg.key}
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={seg.color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={`${dashLength} ${circumference}`}
            transform={`rotate(${-90 + i * stepDeg} ${cx} ${cy})`}
          />
        ))}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
        <span className="text-[10px] font-medium text-[#6B7280] leading-tight max-w-[84px]">
          {label}
        </span>
        <span className="mt-1 text-xl font-bold leading-none tracking-tight text-gray-900 tabular-nums">
          {marginPercent}
        </span>
      </div>
    </div>
  );
}

export function JobProfitabilityCard() {
  const intl = useIntl();
  const demoAmount = intl.formatMessage({ id: "jobs.detail.profitDemoAmount" });

  return (
    <div className="w-full bg-white rounded-xl border border-[#E5E7EB] shadow-sm overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2.5 bg-[#ECFDF5] border-b border-[#D1FAE5]">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <HiOutlineInformationCircle className="h-4 w-4" strokeWidth={2} aria-hidden />
        </span>
        <h3 className="text-sm font-semibold text-gray-900">
          {intl.formatMessage({ id: "jobs.detail.highProfitability" })}
        </h3>
      </div>
      <div className="p-4 flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6">
        <div className="flex justify-center sm:justify-start shrink-0">
          <ProfitabilityDonutChart
            marginPercent="50%"
            label={intl.formatMessage({ id: "jobs.detail.profitMarginLabel" })}
          />
        </div>
        <ul className="flex-1 min-w-0 rounded-lg border border-[#EEF0F2] overflow-hidden bg-white divide-y divide-[#F3F4F6]">
          {DONUT_SEGMENTS.map((seg) => {
            const isProfit = seg.key === "profit";
            return (
              <li
                key={seg.key}
                className={`flex items-center justify-between gap-3 px-3 py-2 text-sm border-none ${
                  isProfit ? "bg-[#F9FAFB] font-semibold border-t  border-[#E5E7EB]" : ""
                }`}
              >
                <span className="flex items-center gap-2 min-w-0 text-gray-800">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: seg.color }}
                    aria-hidden
                  />
                  <span
                    className={`text-[13px] leading-snug ${isProfit ? "text-gray-900 font-semibold" : "text-gray-700"}`}
                  >
                    {intl.formatMessage({ id: seg.labelKey })}
                  </span>
                </span>
                <span
                  className={`shrink-0 text-[13px] tabular-nums text-gray-900 ${isProfit ? "font-bold" : "font-medium"}`}
                >
                  {demoAmount}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

const JOB_TABS = [
  "schedule",
  "products",
  "expenses",
  "invoices",
  "activities",
] as const;

type JobTabId = (typeof JOB_TABS)[number];

function scheduleRowStatus(
  a: ScheduleAssessment,
  intl: IntlShape,
): { status: "overdue" | "upcoming" | "assessment_complete"; label: string } {
  if (a.isCompleted) {
    return {
      status: "assessment_complete",
      label: intl.formatMessage({ id: "jobs.detail.scheduleStatusDone" }),
    };
  }
  const raw = a.startDate ?? a.scheduledAt ?? "";
  const parsed = Date.parse(String(raw).replace(/(\d{1,2})\/(\d{1,2})\/(\d{4})/, "$3-$1-$2"));
  const t = Number.isNaN(parsed) ? null : parsed;
  if (t != null && t < Date.now()) {
    return {
      status: "overdue",
      label: intl.formatMessage({ id: "jobs.detail.scheduleStatusOverdue" }),
    };
  }
  return {
    status: "upcoming",
    label: intl.formatMessage({ id: "jobs.detail.scheduleStatusUpcoming" }),
  };
}

export function JobScheduleTabsCard({
  assessments,
  onAddNew,
}: {
  assessments: ScheduleAssessment[];
  onAddNew: () => void;
}) {
  const intl = useIntl();
  const [active, setActive] = useState<JobTabId>("schedule");

  return (
    <div className="w-full bg-white rounded-xl border border-[#E5E7EB] shadow-sm overflow-hidden">
      <div className="border-b border-[#E5E7EB] px-1 pt-1 flex flex-wrap items-end justify-between gap-2">
        <div className="flex flex-wrap gap-0 min-w-0">
          {JOB_TABS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setActive(id)}
              className={`px-2.5 sm:px-3 pb-2.5 pt-2 text-[13px] font-medium transition-colors border-b-2 -mb-px whitespace-nowrap w-fit ${
                active === id
                  ? "text-gray-900 border-current"
                  : "text-gray-500 border-transparent hover:text-gray-700"
              }`}
              style={
                active === id ? { borderBottomColor: ACCENT_TAB } : undefined
              }
            >
              {intl.formatMessage({ id: `jobs.detail.tab.${id}` })}
            </button>
          ))}
        </div>
        {active === "schedule" && (
          <div className="pb-2 px-1 shrink-0">
            <SyncfusionButton
              variant="primary"
              type="button"
              onClick={onAddNew}
              className="!rounded-lg !px-3 !py-1.5 !text-[13px] !font-medium !inline-flex !items-center !gap-1.5"
              style={{
                backgroundColor: "#0A0A0A",
                color: "#fff",
                border: "none",
              }}
            >
              <span className="flex items-center gap-2 text-white">  
                <HiMiniPlus className="w-4 h-4 shrink-0" aria-hidden />
                {intl.formatMessage({ id: "jobs.detail.addNew" })}
              </span>
            </SyncfusionButton>
          </div>
        )}
      </div>

      <div className="p-3 sm:p-4">
        {active !== "schedule" && (
          <p className="text-[13px] text-gray-500 py-6 text-center">
            {intl.formatMessage({ id: "jobs.detail.tabPlaceholder" })}
          </p>
        )}
        {active === "schedule" && (
          <JobScheduleList assessments={assessments} />
        )}
      </div>
    </div>
  );
}

function ScheduleStatusPill({
  status,
  label,
}: {
  status: "overdue" | "upcoming" | "assessment_complete";
  label: string;
}) {
  const cls =
    status === "overdue"
      ? "bg-[#FEE2E2] text-[#B91C1C]"
      : status === "upcoming"
        ? "bg-[#FFEDD5] text-[#C2410C]"
        : "bg-[#D1FAE5] text-[#047857]";
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${cls}`}
    >
      {label}
    </span>
  );
}

function JobScheduleList({ assessments }: { assessments: ScheduleAssessment[] }) {
  const intl = useIntl();
  const isRTL = intl.locale === "ar";

  if (!assessments.length) {
    return (
      <p className="text-[13px] text-gray-500 py-4 text-center">
        {intl.formatMessage({ id: "jobs.detail.scheduleEmpty" })}
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-2.5">
      {assessments.map((a) => {
        const { status, label } = scheduleRowStatus(a, intl);
        const when =
          a.scheduledAt ??
          [a.startDate, a.startTime].filter(Boolean).join(" ") ??
          "—";
        const person = a.teamMembers?.[0]?.name ?? "—";
        return (
          <li
            key={a.id}
            className="flex flex-wrap items-center gap-2 justify-between rounded-lg border border-[#E5E7EB] bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
          >
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-gray-900 leading-snug">
                {when}
              </p>
              <p className="text-[12px] text-[#6B7280] mt-1 flex items-center gap-1.5">
                <FiUser className="h-3.5 w-3.5 shrink-0 text-gray-400" aria-hidden />
                {person}
              </p>
              {a.isCompleted && Boolean(when) && (
                <p className="text-[11px] text-[#6B7280] mt-1.5 flex items-center gap-1">
                  <HiOutlineCalendar className="h-3.5 w-3.5 shrink-0 text-gray-400" aria-hidden />
                  {intl.formatMessage(
                    { id: "jobs.detail.scheduleCompletedOn" },
                    { when: String(when) },
                  )}
                </p>
              )}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <ScheduleStatusPill status={status} label={label} />
              <DropdownMenu
                isRTL={isRTL}
                width={180}
                align="right"
                trigger={
                  <button
                    type="button"
                    className="p-1.5 rounded-md text-gray-500 hover:bg-gray-50"
                    aria-label={intl.formatMessage({
                      id: "jobs.detail.scheduleRowMenu",
                    })}
                  >
                    <HiOutlineEllipsisHorizontal className="h-5 w-5" />
                  </button>
                }
              >
                {(close) => (
                  <button
                    type="button"
                    className="w-full text-start px-4 py-2 text-[13px] text-gray-700 hover:bg-gray-50"
                    onClick={() => {
                      close();
                      toast.info(
                        intl.formatMessage({ id: "jobs.detail.actionComingSoon" }),
                      );
                    }}
                  >
                    {intl.formatMessage({ id: "jobs.detail.scheduleRowView" })}
                  </button>
                )}
              </DropdownMenu>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function JobQuotationCard({ request }: { request: RequestDetail }) {
  const intl = useIntl();
  const isRTL = intl.locale === "ar";

  return (
    <div className="w-full bg-white rounded-xl border border-[#E5E7EB] shadow-sm overflow-hidden">
      <div className="p-4 flex gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F3F4F6] text-[#6B7280]">
          <HiOutlineDocumentText className="h-5 w-5" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-gray-900 truncate">
                {intl.formatMessage(
                  { id: "jobs.detail.quotationTitle" },
                  {
                    id: String(request.requestNumber).replace(/^#/, ""),
                  },
                )}
              </p>
              <p className="text-[11px] text-[#6B7280] mt-1 flex items-center gap-1">
                <HiOutlineClock className="h-3.5 w-3.5 shrink-0" aria-hidden />
                {request.date}
              </p>
            </div>
            <DropdownMenu
              isRTL={isRTL}
              width={180}
              trigger={
                <button
                  type="button"
                  className="shrink-0 p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50"
                  aria-label={intl.formatMessage({ id: "jobs.detail.quotationMenu" })}
                >
                  <HiOutlineEllipsisHorizontal className="h-5 w-5" />
                </button>
              }
            >
              {(close) => (
                <button
                  type="button"
                  className="w-full text-start px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                  onClick={() => close()}
                >
                  {intl.formatMessage({ id: "jobs.detail.viewQuotation" })}
                </button>
              )}
            </DropdownMenu>
          </div>
          <div className="mt-2">
            <span className="inline-flex items-center rounded-md bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-semibold text-[#166534]">
              {intl.formatMessage({ id: "jobs.detail.quotationApproved" })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function OverviewRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4 py-2 border-b border-[#F3F4F6] last:border-0">
      <span className="text-[11px] font-medium text-[#6B7280] shrink-0">{label}</span>
      <div className="text-[13px] text-gray-900 min-w-0 text-start sm:text-end sm:max-w-[62%]">
        {children}
      </div>
    </div>
  );
}

export function JobOverviewCard({ job }: { job: Job }) {
  const intl = useIntl();

  return (
    <div className="w-full bg-white rounded-xl border border-[#E5E7EB] shadow-sm overflow-hidden">
      <div className="px-4 py-2.5 border-b border-[#E5E7EB] bg-[#FAFAFA]">
        <h3 className="text-[13px] font-semibold text-gray-900">
          {intl.formatMessage({ id: "jobs.detail.overviewTitle" })}
        </h3>
      </div>
      <div className="px-4 py-2">
        <OverviewRow label={intl.formatMessage({ id: "requests.details.status" })}>
          <StatusBadge status={job.status} label={job.statusLabel} />
        </OverviewRow>
        <OverviewRow label={intl.formatMessage({ id: "jobs.detail.jobType" })}>
          {intl.formatMessage({ id: "jobs.detail.jobTypeOneOff" })}
        </OverviewRow>
        <OverviewRow label={intl.formatMessage({ id: "jobs.detail.jobId" })}>
          #{job.jobId}
        </OverviewRow>
        <OverviewRow label={intl.formatMessage({ id: "jobs.detail.startedOn" })}>
          {job.createdAt ? job.createdAt: '_'}
        </OverviewRow>
        <OverviewRow label={intl.formatMessage({ id: "jobs.detail.endsOn" })}>
          {job.updatedAt ? job.updatedAt: '_'}
        </OverviewRow>
        <OverviewRow label={intl.formatMessage({ id: "jobs.detail.salesPerson" })}>
          {job.salesPerson?.trim()
            ? job.salesPerson.trim()
            : intl.formatMessage({ id: "jobs.detail.placeholderDash" })}
        </OverviewRow>
        <OverviewRow
          label={intl.formatMessage({ id: "jobs.detail.billingFrequency" })}
        >
          {intl.formatMessage({ id: "jobs.detail.billingUponCompletion" })}
        </OverviewRow>
      </div>
      <div className="px-4 pb-4 border-t border-[#F3F4F6]">
        <p className="text-[11px] font-medium text-[#6B7280] mt-3 mb-1.5">
          {intl.formatMessage({ id: "requests.details.requestDescription" })}
        </p>
        <p className="text-[13px] text-gray-800 leading-relaxed whitespace-pre-wrap">
          {job.description?.trim()
            ? job.description
            : intl.formatMessage({ id: "jobs.detail.noDescription" })}
        </p>
        <p className="text-[11px] font-medium text-[#6B7280] mt-4 mb-2">
          {intl.formatMessage({ id: "jobs.detail.shareWorkImages" })}
        </p>
        <div className="h-20 w-full max-w-[180px] rounded-lg border border-dashed border-[#E5E7EB] bg-[#F9FAFB]" />
      </div>
    </div>
  );
}
