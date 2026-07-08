'use client'

import { useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import { useRouter, useSearchParams, useParams } from "next/navigation";
import { Calendar, MapPin, Search, ListFilter } from "lucide-react";
import { ListCard } from "@/app/components/ListCard";
import type { Quote, QuotesFilters } from "./types";

const SEARCH_PARAM_SEARCH = "search";
const SEARCH_PARAM_STATUS = "status";

const MOCK_QUOTES: Quote[] = [
  {
    id: "qt1",
    title: "Annual AC maintenance contract for 4 split units.",
    clientName: "Ahmed Al-Saud",
    location: "Al Yasmin, Riyadh",
    street: "Al Yasmin",
    city: "Riyadh",
    province: "Riyadh Province",
    status: "pending",
    statusValue: "in_review",
    statusKey: 2,
    statusLabel: "In Review",
    createdAt: "2026-06-26T10:00:00Z",
    code: "QT-7841",
    amount: "2,438.00 SAR",
  },
  {
    id: "qt2",
    title: "Bathroom plumbing repair and mixer tap replacement.",
    clientName: "Nora Al-Otaibi",
    location: "Al Olaya, Riyadh",
    street: "Al Olaya",
    city: "Riyadh",
    province: "Riyadh Province",
    status: "approved",
    statusValue: "approved",
    statusKey: 4,
    statusLabel: "Approved",
    createdAt: "2026-06-18T14:30:00Z",
    code: "QT-7836",
    amount: "724.50 SAR",
  },
];

const statusVariantMap: Record<string, "warning" | "success" | "danger" | "info" | "default"> = {
  pending: "warning",
  in_review: "warning",
  approved: "success",
  draft: "default",
  rejected: "danger",
};

function formatLocation(q: Quote): string {
  const parts = [q.street, q.city, q.province].filter(Boolean);
  return parts.length ? parts.join(", ") : (q.location ?? "");
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function filterQuotes(quotes: Quote[], filters: QuotesFilters): Quote[] {
  let result = [...quotes];
  if (filters.search) {
    const q = filters.search.toLowerCase();
    result = result.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.code?.toLowerCase().includes(q) ||
        r.clientName.toLowerCase().includes(q),
    );
  }
  if (filters.status?.length) {
    const keys = filters.status.map(Number).filter((n) => !Number.isNaN(n));
    if (keys.length) result = result.filter((r) => keys.includes(r.statusKey));
  }
  return result;
}

export function QuotesPage() {
  const t = useTranslations();
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams();
  const locale = (params?.locale as string) || "en";

  const filters: QuotesFilters = useMemo(
    () => ({
      search: searchParams.get(SEARCH_PARAM_SEARCH) ?? "",
      status: searchParams.getAll(SEARCH_PARAM_STATUS).filter(Boolean),
    }),
    [searchParams],
  );

  const filtered = useMemo(
    () => filterQuotes(MOCK_QUOTES, filters),
    [filters],
  );

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const p = new URLSearchParams(searchParams.toString());
      if (e.target.value) p.set(SEARCH_PARAM_SEARCH, e.target.value);
      else p.delete(SEARCH_PARAM_SEARCH);
      router.replace(`/${locale}/quotes?${p.toString()}`);
    },
    [searchParams, router, locale],
  );

  return (
    <div className="mx-auto w-full max-w-[860px] p-4">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold tracking-tight text-gray-900">
            {t("quotes.title")}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t("quotes.subtitle")}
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
          filtered.map((q) => (
            <ListCard
              key={q.id}
              href={`/${locale}/quotes/${q.id}`}
              refCode={q.code ?? `QT-${q.id.toUpperCase()}`}
              status={{
                label: q.statusLabel,
                variant: statusVariantMap[q.statusValue] ?? "default",
              }}
              title={q.title}
              metaItems={[
                {
                  icon: <Calendar size={12.5} strokeWidth={2} />,
                  text: formatDate(q.createdAt),
                },
                {
                  icon: <MapPin size={12.5} strokeWidth={2} />,
                  text: formatLocation(q),
                },
              ]}
              amount={q.amount}
            />
          ))
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
            <p className="text-base font-medium text-gray-700">
              {t("quotes.emptyState")}
            </p>
            <p className="mt-2 max-w-md text-sm text-gray-500">
              {t("quotes.emptyStateHint")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
