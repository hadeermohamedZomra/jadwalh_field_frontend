'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { Search, ListFilter, Calendar, MapPin } from "lucide-react";
import { ListCard } from "@/app/components/ListCard";
import type { Invoice, InvoicesFilters } from "./types";

const SEARCH_PARAM_SEARCH = "search";
const SEARCH_PARAM_STATUS = "status";

const STATUS_FILTER_OPTIONS = [
  { value: "past_due", label: "Past due" },
  { value: "sent", label: "Sent" },
  { value: "paid", label: "Paid" },
] as const;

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
  if (filters.status) {
    result = result.filter((inv) => inv.statusValue === filters.status);
  }
  return result;
}

export function InvoicesPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();

  const filters: InvoicesFilters = useMemo(
    () => ({
      search: searchParams.get(SEARCH_PARAM_SEARCH) ?? "",
      status: searchParams.get(SEARCH_PARAM_STATUS) ?? "",
    }),
    [searchParams],
  );

  const filtered = useMemo(
    () => filterInvoices(MOCK_INVOICES, filters),
    [filters],
  );

  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false);
  const statusDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(e.target as Node)) {
        setStatusDropdownOpen(false);
      }
    }
    if (statusDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [statusDropdownOpen]);

  const handleStatusToggle = useCallback(
    (value: string) => {
      const p = new URLSearchParams(searchParams.toString());
      if (p.get(SEARCH_PARAM_STATUS) === value) {
        p.delete(SEARCH_PARAM_STATUS);
      } else {
        p.set(SEARCH_PARAM_STATUS, value);
      }
      router.replace(`/clienthub/invoices?${p.toString()}`);
    },
    [searchParams, router],
  );

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const p = new URLSearchParams(searchParams.toString());
      if (e.target.value) p.set(SEARCH_PARAM_SEARCH, e.target.value);
      else p.delete(SEARCH_PARAM_SEARCH);
      router.replace(`/clienthub/invoices?${p.toString()}`);
    },
    [searchParams, router],
  );

  return (
    <div className="mx-auto w-full max-w-[860px] p-4 md:py-8 md:px-0">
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
          <div ref={statusDropdownRef} className="relative">
            <button
              onClick={() => setStatusDropdownOpen((p) => !p)}
              className={`inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border bg-white px-3 text-[13px] font-semibold transition-colors ${
                filters.status
                  ? "border-[#4f46e5] text-[#4f46e5]"
                  : "border-gray-300 text-gray-700 hover:bg-gray-50"
              }`}
            >
              <ListFilter size={16} strokeWidth={2} />
              {t("listPage.filterButton")}
              {filters.status && (
                <span className="rounded-full bg-[#4f46e5]" style={{ width: 6, height: 6 }} />
              )}
            </button>
            {statusDropdownOpen && (
              <div className="absolute right-0 top-full z-50 mt-1 w-[200px] rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg">
                {STATUS_FILTER_OPTIONS.map((opt) => {
                  const selected = filters.status === opt.value;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => handleStatusToggle(opt.value)}
                      className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] border-none bg-transparent cursor-pointer ${
                        selected ? "font-semibold text-[#4f46e5] bg-indigo-50" : "text-gray-700 hover:bg-gray-100"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {filtered.length > 0 ? (
          filtered.map((inv) => (
            <ListCard
              key={inv.id}
              href={`/clienthub/invoices/${inv.id}/pay`}
              refCode={inv.refCode}
              status={{
                label: inv.statusLabel,
                variant: statusVariantMap[inv.statusValue] ?? "default",
              }}
              title={inv.serviceName}
              // titleClassName="mt-1 text-[14px] font-medium text-[var(--gray-600)]"
              metaItems={[
                {
                  icon: <Calendar size={12.5} strokeWidth={2} />,
                  text: inv.dueLabel,
                },
                {
                  icon: <MapPin size={12.5} strokeWidth={2} />,
                  text: inv.location,
                },
              ]}
              amount={inv.amount}
            />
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
