'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { useRouter, useSearchParams, useParams } from "next/navigation"
import { Calendar, MapPin, Search, ListFilter, Check } from "lucide-react"
import { ListCard } from "@/app/components/ListCard"
import { useInfiniteServiceRequests } from "@/app/services"
import type { Request } from "./types"

const SEARCH_PARAM_SEARCH = "search"
const SEARCH_PARAM_DATE = "date"
const SEARCH_PARAM_STATUS = "status"

const STATUS_FILTER_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "in_review", label: "In Review" },
  { value: "new", label: "New" },
  { value: "assessment_complete", label: "Assessment Complete" },
  { value: "overdue", label: "Overdue" },
  { value: "unscheduled", label: "Unscheduled" },
  { value: "converted", label: "Converted" },
  { value: "approved", label: "Approved" },
  { value: "draft", label: "Draft" },
] as const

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
}

function formatProperty(r: Request): string {
  const parts = [r.street, r.city, r.province].filter(Boolean)
  return parts.length ? parts.join(", ") : (r.location ?? "")
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr)
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

export function RequestsPage() {
  const t = useTranslations()
  const router = useRouter()
  const searchParams = useSearchParams()
  const params = useParams()
  const locale = (params?.locale as string) || "en"

  const filters = useMemo(
    () => ({
      search: searchParams.get(SEARCH_PARAM_SEARCH) ?? "",
      date: searchParams.get(SEARCH_PARAM_DATE) ?? "",
      status: searchParams.getAll(SEARCH_PARAM_STATUS).filter(Boolean),
    }),
    [searchParams],
  )

  const apiParams = useMemo(
    () => ({
      search: filters.search || undefined,
      date: filters.date || undefined,
      status: filters.status && filters.status.length ? filters.status : undefined,
    }),
    [filters.search, filters.date, filters.status],
  )

  const {
    data,
    isPending,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteServiceRequests(apiParams, { enabled: !!apiParams })

  const requests = useMemo(
    () => data?.pages.flatMap((p) => p.data) ?? [],
    [data?.pages],
  )

  const loadMoreRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const el = loadMoreRef.current
    if (!el || !hasNextPage || isFetchingNextPage) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void fetchNextPage()
      },
      { rootMargin: "100px", threshold: 0.1 },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [fetchNextPage, hasNextPage, isFetchingNextPage])

  const [statusDropdownOpen, setStatusDropdownOpen] = useState(false)
  const statusDropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(e.target as Node)) {
        setStatusDropdownOpen(false)
      }
    }
    if (statusDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [statusDropdownOpen])

  const handleStatusToggle = useCallback(
    (value: string) => {
      const p = new URLSearchParams(searchParams.toString())
      const current = p.getAll(SEARCH_PARAM_STATUS).filter(Boolean)
      if (current.includes(value)) {
        const next = current.filter((s) => s !== value)
        p.delete(SEARCH_PARAM_STATUS)
        for (const s of next) p.append(SEARCH_PARAM_STATUS, s)
      } else {
        p.append(SEARCH_PARAM_STATUS, value)
      }
      router.replace(`/${locale}/requests?${p.toString()}`)
    },
    [searchParams, router, locale],
  )

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const p = new URLSearchParams(searchParams.toString())
      if (e.target.value) p.set(SEARCH_PARAM_SEARCH, e.target.value)
      else p.delete(SEARCH_PARAM_SEARCH)
      router.replace(`/${locale}/requests?${p.toString()}`)
    },
    [searchParams, router, locale],
  )

  return (
    <div className="mx-auto w-full max-w-[860px] p-4">
      <div className="mb-6 flex items-start justify-between gap-4 flex-col md:flex-row">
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
          <div ref={statusDropdownRef} className="relative">
            <button
              onClick={() => setStatusDropdownOpen((p) => !p)}
              className="inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-[13px] font-semibold text-gray-700 transition-colors hover:bg-gray-50"
            >
              <ListFilter size={16} strokeWidth={2} />
              {t("listPage.filterButton")}
              {filters.status.length > 0 && (
                <span className="flex size-[18px] items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white">
                  {filters.status.length}
                </span>
              )}
            </button>
            {statusDropdownOpen && (
              <div className="absolute right-0 top-full z-50 mt-1 w-[200px] rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg">
                {STATUS_FILTER_OPTIONS.map((opt) => {
                  const selected = filters.status.includes(opt.value)
                  return (
                    <button
                      key={opt.value}
                      onClick={() => handleStatusToggle(opt.value)}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] text-gray-700 hover:bg-gray-100 border-none bg-transparent cursor-pointer"
                    >
                      <span
                        className={`flex size-4 shrink-0 items-center justify-center rounded border ${
                          selected ? "border-indigo-600 bg-indigo-600" : "border-gray-300"
                        }`}
                      >
                        {selected && <Check size={11} strokeWidth={3} className="text-white" />}
                      </span>
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {isPending ? (
        <div className="flex flex-col gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="block rounded-xl border border-gray-200 bg-white px-5 py-4 animate-pulse"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="h-3 w-20 rounded bg-gray-200" />
                <div className="h-5 w-16 rounded-full bg-gray-200" />
              </div>
              <div className="mt-3 h-4 w-3/4 rounded bg-gray-200" />
              <div className="mt-4 flex items-center justify-between border-t border-gray-200 pt-3">
                <div className="flex gap-4">
                  <div className="h-3 w-24 rounded bg-gray-200" />
                  <div className="h-3 w-32 rounded bg-gray-200" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-gray-50 px-6 py-12 text-center">
          <p className="text-base font-medium text-red-600">
            {t("requests.errorState")}
          </p>
        </div>
      ) : requests.length > 0 ? (
        <>
          <div className="flex flex-col gap-4">
            {requests.map((r) => (
              <ListCard
                key={r.id}
                href={`/${locale}/requests/${r.id}`}
                refCode={r.code ?? ""}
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
            ))}
          </div>

          <div ref={loadMoreRef} className="h-4 shrink-0" aria-hidden />

          {isFetchingNextPage && (
            <div className="flex justify-center py-4">
              <div className="size-6 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" />
            </div>
          )}
        </>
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
  )
}
