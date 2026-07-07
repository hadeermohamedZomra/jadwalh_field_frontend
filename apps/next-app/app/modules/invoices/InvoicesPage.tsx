'use client'

import { useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import { useRouter, useSearchParams, useParams } from "next/navigation";
import Link from "next/link";
import { Search, ListFilter, Calendar, MapPin } from "lucide-react";
import { StatusPill } from "@/app/components/StatusPill";
import type { Invoice, InvoicesFilters } from "./types";

const SEARCH_PARAM_SEARCH = "search";

const MOCK_INVOICES: Invoice[] = [
  {
    id: "in1",
    refCode: "INV-5520",
    statusValue: "past_due",
    statusLabel: "Past due",
    serviceName: "Annual AC maintenance contract",
    dueLabel: "Due 20 Jun 2026",
    location: "Al Yasmin, Riyadh",
    amount: "2,438.00 SAR",
    totalAmount: "4,876.00 SAR",
  },
  {
    id: "in2",
    refCode: "INV-5511",
    statusValue: "sent",
    statusLabel: "Sent but not due",
    serviceName: "Bathroom plumbing repair",
    dueLabel: "Due 15 Jul 2026",
    location: "Al Olaya, Riyadh",
    amount: "724.50 SAR",
    totalAmount: "724.50 SAR",
  },
  {
    id: "in3",
    refCode: "INV-5498",
    statusValue: "paid",
    statusLabel: "Paid",
    serviceName: "Villa deep cleaning",
    dueLabel: "Paid 12 Jun 2026",
    location: "Al Yasmin, Riyadh",
    amount: "690.00 SAR",
    totalAmount: "690.00 SAR",
  },
];

const statusVariantMap: Record<string, "warning" | "success" | "info" | "danger" | "neutral" | "default"> = {
  past_due: "warning",
  sent: "info",
  paid: "success",
};

function filterInvoices(
  items: Invoice[],
  filters: InvoicesFilters,
): Invoice[] {
  let result = [...items];
  if (filters.search) {
    const q = filters.search.toLowerCase();
    result = result.filter(
      (inv) =>
        inv.refCode.toLowerCase().includes(q) ||
        inv.serviceName.toLowerCase().includes(q) ||
        inv.location.toLowerCase().includes(q),
    );
  }
  return result;
}

export function InvoicesPage() {
  const t = useTranslations();
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams();
  const locale = (params?.locale as string) || "en";

  const filters: InvoicesFilters = useMemo(
    () => ({
      search: searchParams.get(SEARCH_PARAM_SEARCH) ?? "",
    }),
    [searchParams],
  );

  const filtered = useMemo(
    () => filterInvoices(MOCK_INVOICES, filters),
    [filters],
  );

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const p = new URLSearchParams(searchParams.toString());
      if (e.target.value) p.set(SEARCH_PARAM_SEARCH, e.target.value);
      else p.delete(SEARCH_PARAM_SEARCH);
      router.replace(`/${locale}/invoices?${p.toString()}`);
    },
    [searchParams, router, locale],
  );

  return (
    <div className="mx-auto w-full max-w-[860px] p-6">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold tracking-tight text-gray-900">
            {t("invoices.title")}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t("invoices.subtitle")}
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
          filtered.map((inv) => (
            <Link
              key={inv.id}
              href={`/${locale}/invoices/${inv.id}/pay`}
              style={{ boxShadow: "var(--shadow-card)" }}
              className="flex items-center justify-between gap-6 rounded-xl border border-gray-200 bg-white px-5 py-4 no-underline transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--accent-indigo)] hover:shadow-[var(--shadow-pop)]"
            >
              <div className="min-w-0 flex-1">
                <span className="text-xs font-semibold text-gray-500">
                  {inv.refCode}
                </span>
                <div className="mt-1 text-[14px] font-medium text-[var(--gray-600)]">
                  {inv.serviceName}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-[5px] text-[12.5px] text-gray-500">
                    <Calendar size={12.5} strokeWidth={2} />
                    <span>{inv.dueLabel}</span>
                  </span>
                  <span className="inline-flex items-center gap-[5px] text-[12.5px] text-gray-500">
                    <MapPin size={12.5} strokeWidth={2} />
                    <span>{inv.location}</span>
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-1">
                <StatusPill
                  label={inv.statusLabel}
                  variant={statusVariantMap[inv.statusValue] ?? "default"}
                />
                <div className="mt-1 text-[17px] font-bold text-gray-900">
                  {inv.amount}
                </div>
                <div className="text-[11px] text-gray-400">
                  {t("invoices.fromTotal", { total: inv.totalAmount })}
                </div>
              </div>
            </Link>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
            <p className="text-base font-medium text-gray-700">
              {t("invoices.emptyState")}
            </p>
            <p className="mt-2 max-w-md text-sm text-gray-500">
              {t("invoices.emptyStateHint")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
