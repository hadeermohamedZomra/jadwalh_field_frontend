'use client'

import { useCallback, useMemo } from "react";
import { useTranslations } from "next-intl";
import { useRouter, useSearchParams, useParams } from "next/navigation";
import { MapPin, Search, ListFilter } from "lucide-react";
import { ListCard } from "@/app/components/ListCard";
import type { Appointment, AppointmentsFilters } from "./types";

const SEARCH_PARAM_SEARCH = "search";

const MOCK_APPOINTMENTS: Appointment[] = [
  {
    id: "apt-1042",
    refCode: "APT-1042",
    statusValue: "upcoming",
    statusLabel: "Upcoming",
    dateTime: "Thu, 2 Jul 2026 · 10:00 AM",
    location: "Al Yasmin, Riyadh",
  },
  {
    id: "apt-1045",
    refCode: "APT-1045",
    statusValue: "upcoming",
    statusLabel: "Upcoming",
    dateTime: "Sat, 5 Jul 2026 · 4:00 PM",
    location: "Al Olaya, Riyadh",
  },
  {
    id: "apt-1021",
    refCode: "APT-1021",
    statusValue: "done",
    statusLabel: "Done",
    dateTime: "Mon, 15 Jun 2026 · 9:00 AM",
    location: "Al Yasmin, Riyadh",
  },
  {
    id: "apt-1009",
    refCode: "APT-1009",
    statusValue: "done",
    statusLabel: "Done",
    dateTime: "Tue, 27 May 2026 · 1:00 PM",
    location: "Al Narjis, Riyadh",
  },
];

const statusVariantMap: Record<string, "warning" | "success" | "danger" | "info" | "neutral" | "default"> = {
  upcoming: "neutral",
  done: "success",
  cancelled: "danger",
};

function filterAppointments(
  items: Appointment[],
  filters: AppointmentsFilters,
): Appointment[] {
  let result = [...items];
  if (filters.search) {
    const q = filters.search.toLowerCase();
    result = result.filter(
      (a) =>
        a.refCode.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q),
    );
  }
  return result;
}

export function AppointmentsPage() {
  const t = useTranslations();
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams();
  const locale = (params?.locale as string) || "en";

  const filters: AppointmentsFilters = useMemo(
    () => ({
      search: searchParams.get(SEARCH_PARAM_SEARCH) ?? "",
    }),
    [searchParams],
  );

  const filtered = useMemo(
    () => filterAppointments(MOCK_APPOINTMENTS, filters),
    [filters],
  );

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const p = new URLSearchParams(searchParams.toString());
      if (e.target.value) p.set(SEARCH_PARAM_SEARCH, e.target.value);
      else p.delete(SEARCH_PARAM_SEARCH);
      router.replace(`/${locale}/appointments?${p.toString()}`);
    },
    [searchParams, router, locale],
  );

  return (
    <div className="mx-auto w-full max-w-[860px] p-4">
      <div className="mb-6 flex items-start justify-between gap-4 flex-col md:flex-row">
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold tracking-tight text-gray-900">
            {t("appointments.title")}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {t("appointments.subtitle")}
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
          filtered.map((a) => (
            <ListCard
              key={a.id}
              refCode={a.refCode}
              status={{
                label: a.statusLabel,
                variant: statusVariantMap[a.statusValue] ?? "neutral",
              }}
              date={a.dateTime}
              metaItems={[
                {
                  icon: <MapPin size={12.5} strokeWidth={2} />,
                  text: a.location,
                },
              ]}
            />
          ))
        ) : (
          <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
            <p className="text-base font-medium text-gray-700">
              {t("appointments.emptyState")}
            </p>
            <p className="mt-2 max-w-md text-sm text-gray-500">
              {t("appointments.emptyStateHint")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
