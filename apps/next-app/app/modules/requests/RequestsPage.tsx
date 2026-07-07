'use client'

import { useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import { useRouter, useSearchParams, useParams } from "next/navigation";
import { Calendar, MapPin, Search, ListFilter } from "lucide-react";
import { ListCard } from "@/app/components/ListCard";
import type { Request, RequestsFilters } from "./types";

const SEARCH_PARAM_SEARCH = "search";
const SEARCH_PARAM_DATE = "date";
const SEARCH_PARAM_STATUS = "status";

const MOCK_REQUESTS: Request[] = [
  {
    id: "rq1",
    title: "Master bedroom split AC isn't cooling — needs inspection and gas refill.",
    clientName: "Ahmed Al-Saud",
    clientTitle: "Mr",
    clientStatusKey: 1,
    clientStatusLabel: "Active",
    clientStatus: "active",
    location: "Al Yasmin, Riyadh",
    street: "Al Yasmin",
    city: "Riyadh",
    province: "Riyadh Province",
    status: "pending",
    statusValue: "in_review",
    statusKey: 2,
    statusLabel: "In Review",
    createdAt: "2026-06-28T10:00:00Z",
    code: "REQ-3092",
  },
  {
    id: "rq2",
    title: "Kitchen sink drainage issue — stubborn clog in main pipe.",
    clientName: "Nora Al-Otaibi",
    clientTitle: "Ms",
    clientStatusKey: 1,
    clientStatusLabel: "Active",
    clientStatus: "active",
    location: "Al Olaya, Riyadh",
    street: "Al Olaya",
    city: "Riyadh",
    province: "Riyadh Province",
    status: "new",
    statusValue: "new",
    statusKey: 1,
    statusLabel: "New",
    createdAt: "2026-07-01T14:30:00Z",
    code: "REQ-3093",
  },
  {
    id: "rq3",
    title: "Annual AC maintenance for villa — 4 units need service.",
    clientName: "Fahad Al-Harbi",
    clientTitle: "Mr",
    clientStatusKey: 1,
    clientStatusLabel: "Active",
    clientStatus: "active",
    status: "assessment_complete",
    statusValue: "assessment_complete",
    statusKey: 3,
    statusLabel: "Assessment Complete",
    createdAt: "2026-06-25T08:00:00Z",
    code: "REQ-3091",
  },
];

const statusVariantMap: Record<string, "warning" | "success" | "danger" | "info" | "default"> = {
  pending: "warning",
  in_review: "warning",
  new: "info",
  assessment_complete: "success",
  overdue: "danger",
  unscheduled: "default",
  converted: "success",
  approved: "success",
  draft: "default",
};

function formatProperty(r: Request): string {
  const parts = [r.street, r.city, r.province].filter(Boolean);
  return parts.length ? parts.join(", ") : (r.location ?? "");
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function filterRequests(
  requests: Request[],
  filters: RequestsFilters,
): Request[] {
  let result = [...requests];
  if (filters.status?.length) {
    const statusKeys = filters.status
      .map(Number)
      .filter((n) => !Number.isNaN(n));
    if (statusKeys.length) {
      result = result.filter((r) => statusKeys.includes(r.statusKey));
    }
  }
  return result;
}

export function RequestsPage() {
  const t = useTranslations();
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams();
  const locale = (params?.locale as string) || "en";

  const filters: RequestsFilters = useMemo(
    () => ({
      search: searchParams.get(SEARCH_PARAM_SEARCH) ?? "",
      date: searchParams.get(SEARCH_PARAM_DATE) ?? "",
      status: searchParams.getAll(SEARCH_PARAM_STATUS).filter(Boolean),
    }),
    [searchParams],
  );

  const filtered = useMemo(
    () => filterRequests(MOCK_REQUESTS, filters),
    [filters],
  );

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const p = new URLSearchParams(searchParams.toString());
      if (e.target.value) p.set(SEARCH_PARAM_SEARCH, e.target.value);
      else p.delete(SEARCH_PARAM_SEARCH);
      router.replace(`/${locale}/requests?${p.toString()}`);
    },
    [searchParams, router, locale],
  );

  return (
    <div className="mx-auto w-full max-w-[860px] p-6">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold tracking-tight text-gray-900">
            {t("requests.title")}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t("requests.subtitle")}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="flex h-[34px] w-[200px] items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-gray-400">
            <Search size={16} strokeWidth={2} />
            <input
              placeholder={t("listPage.searchPlaceholder")}
              value={filters.search}
              onChange={handleSearchChange}
              className="h-full flex-1 border-none bg-transparent text-[13px] text-gray-700 outline-none placeholder:text-gray-400"
            />
          </div>
          <div className="relative">
            <button className="inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-[13px] font-semibold text-gray-700 transition-colors hover:bg-gray-50">
              <ListFilter size={16} strokeWidth={2} />
              {t("listPage.filterButton")}
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {filtered.length > 0 ? (
          filtered.map((r) => (
            <ListCard
              key={r.id}
              href={`/${locale}/requests/${r.id}`}
              refCode={r.code ?? `REQ-${r.id.toUpperCase()}`}
              status={{
                label: r.statusLabel,
                variant: statusVariantMap[r.statusValue] ?? "default",
              }}
              title={r.title}
              metaItems={[
                {
                  icon: <Calendar size={12.5} strokeWidth={2} />,
                  text: formatDate(r.createdAt),
                },
                {
                  icon: <MapPin size={12.5} strokeWidth={2} />,
                  text: formatProperty(r),
                },
              ]}
            />
          ))
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
            <p className="text-base font-medium text-gray-700">
              {t("requests.emptyState")}
            </p>
            <p className="mt-2 max-w-md text-sm text-gray-500">
              {t("requests.emptyStateHint")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
