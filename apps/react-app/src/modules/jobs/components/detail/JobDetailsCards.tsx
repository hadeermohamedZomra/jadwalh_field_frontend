import { type ReactNode, useMemo } from "react";
import { useIntl } from "react-intl";
import { useSelector } from "react-redux";
import { Link, useSearchParams } from "react-router-dom";
import {
  HiOutlineDocumentText,
  HiOutlineEllipsisHorizontal,
  HiOutlineInformationCircle,
  HiOutlineClock,
} from "react-icons/hi2";
import { DropdownMenu, StatusBadge } from "@jadwalh-field/ui";
import type { RequestDetail } from "@/modules/requests/types";
import type { Job } from "@/modules/jobs/types";
import type { JobDetailApiResponse } from "@/services/jobs-service";
import { JobProductAndServiceTab } from "./JobProductAndServiceTab";
import { JobVisitsTab } from "./JobVisitsTab";
import { ViewInvoicesList } from "@/modules/CommonTabs/invoicesTab/ViewInvoicesList";
import { getProfileData } from "@/store/profile.slice";
import { formatAmountWithProfileCurrency } from "@/utils/profile-currency";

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
  {
    key: "profit",
    color: "#2563EB",
    labelKey: "jobs.detail.profitLegendProfit",
  },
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
  const profileData = useSelector(getProfileData);
  const currencyCode = profileData?.currency ?? "";
  const demoAmount = formatAmountWithProfileCurrency(
    200,
    intl,
    currencyCode,
    0,
  );

  return (
    <div className="w-full bg-white rounded-xl border border-[#E5E7EB] shadow-sm overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2.5 bg-[#ECFDF5] border-b border-[#D1FAE5]">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <HiOutlineInformationCircle
            className="h-4 w-4"
            strokeWidth={2}
            aria-hidden
          />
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
                  isProfit
                    ? "bg-[#F9FAFB] font-semibold border-t  border-[#E5E7EB]"
                    : ""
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

function resolveJobInvoicesTabContext(raw: JobDetailApiResponse | undefined): {
  clientId?: number;
  addressId?: number;
  clientName?: string;
} {
  if (!raw) return {};
  const client = raw.client;
  const clientIdRaw =
    raw.client_id ??
    (client && typeof client === "object"
      ? (client as { id?: unknown }).id
      : undefined);
  const clientIdNum = Number(clientIdRaw);
  const address = raw.address;
  const addressIdRaw =
    raw.address_id ??
    (address && typeof address === "object"
      ? (address as { id?: unknown }).id
      : undefined);
  const addressIdNum = Number(addressIdRaw);
  const clientName =
    client && typeof client === "object"
      ? String((client as { name?: unknown }).name ?? "").trim()
      : "";

  return {
    ...(Number.isFinite(clientIdNum) && clientIdNum > 0
      ? { clientId: clientIdNum }
      : {}),
    ...(Number.isFinite(addressIdNum) && addressIdNum > 0
      ? { addressId: addressIdNum }
      : {}),
    ...(clientName ? { clientName } : {}),
  };
}

export function JobScheduleTabsCard({
  jobId,
  jobDetailRaw,
}: {
  jobId: string;
  jobDetailRaw: JobDetailApiResponse | undefined;
}) {
  const intl = useIntl();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const active: JobTabId =
    tabParam != null && (JOB_TABS as readonly string[]).includes(tabParam)
      ? (tabParam as JobTabId)
      : "schedule";

  const setActive = (id: JobTabId) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set("tab", id);
    setSearchParams(next, { replace: true });
  };

  const invoiceTabContext = useMemo(
    () => resolveJobInvoicesTabContext(jobDetailRaw),
    [jobDetailRaw],
  );
  const jobIdNum = Number(jobId);

  return (
    <div className="flex min-h-0 w-full flex-col overflow-hidden rounded-xl border border-[#3C3C434A] bg-white shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-x-2 gap-y-1 border-b border-[#3C3C434A] bg-[#F9FAFB] px-1 pt-1">
        <div className="flex min-w-0 flex-1 flex-wrap gap-0">
          {JOB_TABS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setActive(id)}
              className={`cursor-pointer w-fit whitespace-nowrap border-b-2 px-2.5 pb-2.5 pt-2 text-sm font-medium transition-colors -mb-px sm:px-3 ${
                active === id
                  ? "border-b-[2px] border-[#4F46E5] text-[#4F46E5]"
                  : "border-transparent text-[#6B7280]"
              }`}
              style={
                active === id ? { borderBottomColor: ACCENT_TAB } : undefined
              }
            >
              {intl.formatMessage({ id: `jobs.detail.tab.${id}` })}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 p-3 sm:p-3">
        {active === "schedule" && (
          <JobVisitsTab jobId={jobId} jobDetailRaw={jobDetailRaw} />
        )}
        {active === "products" && (
          <JobProductAndServiceTab jobId={jobId} moduleType="job" />
        )}
        {active === "invoices" && (
          <ViewInvoicesList
            scope="job"
            jobId={
              Number.isFinite(jobIdNum) && jobIdNum > 0 ? jobIdNum : undefined
            }
            clientIdOverride={invoiceTabContext.clientId}
            addressIdOverride={invoiceTabContext.addressId}
            prefill={
              invoiceTabContext.clientName
                ? { clientName: invoiceTabContext.clientName }
                : undefined
            }
          />
        )}
        {active !== "products" &&
          active !== "schedule" &&
          active !== "invoices" && (
            <p className="py-6 text-center text-[13px] text-gray-500">
              {intl.formatMessage({ id: "jobs.detail.tabPlaceholder" })}
            </p>
          )}
      </div>
    </div>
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
                  aria-label={intl.formatMessage({
                    id: "jobs.detail.quotationMenu",
                  })}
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
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-start sm:justify-between sm:gap-4 py-2">
      <span className="text-xs text-[#6B7280] shrink-0">{label}</span>
      <div className="truncate text-sm text-[#111827] min-w-0 text-start sm:text-end sm:max-w-[62%]">
        {children}
      </div>
    </div>
  );
}

export function JobOverviewCard({ job }: { job: Job }) {
  const intl = useIntl();

  return (
    <div className="w-full bg-white rounded-xl border  border-[#3C3C434A] shadow-sm overflow-hidden">
      <div className="px-4 py-2.5 border-b  border-[#3C3C434A] bg-[#F9FAFB] h-[46px]">
        <h3 className="text-sm font-medium text-[#111827]">
          {intl.formatMessage({ id: "jobs.detail.overviewTitle" })}
        </h3>
      </div>
      <div className="px-4 py-2">
        <OverviewRow
          label={intl.formatMessage({ id: "requests.details.status" })}
        >
          <StatusBadge status={job.status} label={job.statusLabel} />
        </OverviewRow>
        <OverviewRow label={intl.formatMessage({ id: "jobs.detail.jobType" })}>
          {job.jobValue}
        </OverviewRow>
        <OverviewRow label={intl.formatMessage({ id: "jobs.detail.jobId" })}>
          {job.jobId}
        </OverviewRow>
        <OverviewRow
          label={intl.formatMessage({ id: "jobs.detail.startedOn" })}
        >
          {job.createdAt ? job.createdAt : "_"}
        </OverviewRow>
        <OverviewRow label={intl.formatMessage({ id: "jobs.detail.endsOn" })}>
          {job.updatedAt ? job.updatedAt : "_"}
        </OverviewRow>
        <OverviewRow
          label={intl.formatMessage({ id: "jobs.detail.salesPerson" })}
        >
          {job.salesPerson?.trim() ? job.salesPerson.trim() : "_"}
        </OverviewRow>
        {job.quote?.id ? (
          <OverviewRow
            label={intl.formatMessage({ id: "jobs.detail.fromQuote" })}
          >
            <Link
              to={`/quotes/${job.quote.id}`}
              className="text-sm font-medium text-indigo-600 hover:underline cursor-pointer"
            >
              {job.quote.number ? `#${job.quote.number}` : `#${job.quote.id}`}
            </Link>
          </OverviewRow>
        ) : null}
        {job.serviceRequest?.id || job.quote?.serviceRequest?.id ? (
          <OverviewRow
            label={intl.formatMessage({ id: "jobs.detail.fromRequest" })}
          >
            <Link
              to={`/requests/${
                job.serviceRequest?.id ?? job.quote?.serviceRequest?.id
              }`}
              className="text-sm font-medium text-indigo-600 hover:underline cursor-pointer"
            >
              {job.serviceRequest?.createdAt ??
                job.quote?.serviceRequest?.createdAt ??
                "_"}
            </Link>
          </OverviewRow>
        ) : null}
        <OverviewRow
          label={intl.formatMessage({ id: "jobs.detail.billingFrequency" })}
        >
          {job.frequency_value ? job.frequency_value : "_"}
        </OverviewRow>
      </div>
      <div className="px-4 pb-4">
        <div className="border-y border-[#F3F4F6]">
          <p className="text-xs text-[#6B7280] mt-4 mb-1.5">
            {intl.formatMessage({ id: "requests.details.requestDescription" })}
          </p>
          <p className="text-[13px] text-[#111827] leading-relaxed mb-4 whitespace-pre-wrap">
            {job.description?.trim()
              ? job.description
              : intl.formatMessage({ id: "jobs.detail.noDescription" })}
          </p>
        </div>
        <p className="text-xs text-[#6B7280] mt-4 mb-2">
          {intl.formatMessage({ id: "jobs.detail.shareWorkImages" })}
        </p>
        <div className="h-20 w-full max-w-[180px] rounded-lg border border-dashed border-[#E5E7EB] bg-[#F9FAFB]" />
      </div>
    </div>
  );
}
