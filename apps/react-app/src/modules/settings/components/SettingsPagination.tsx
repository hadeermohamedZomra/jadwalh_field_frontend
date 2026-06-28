import { useMemo } from "react";
import { useIntl } from "react-intl";
import {
  HiMiniChevronDoubleLeft,
  HiMiniChevronDoubleRight,
  HiMiniChevronLeft,
  HiMiniChevronRight,
} from "react-icons/hi2";

interface SettingsPaginationProps {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  /** When set (e.g. Laravel `meta.last_page`), used instead of deriving from total/page size. */
  totalPages?: number;
  onPageChange: (page: number) => void;
  maxVisiblePages?: number;
}

function getVisiblePages(
  currentPage: number,
  totalPages: number,
  maxVisiblePages: number,
) {
  if (totalPages <= maxVisiblePages) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const halfWindow = Math.floor(maxVisiblePages / 2);
  let startPage = Math.max(1, currentPage - halfWindow);
  const maxStartPage = Math.max(1, totalPages - maxVisiblePages + 1);

  if (startPage > maxStartPage) {
    startPage = maxStartPage;
  }

  return Array.from(
    { length: maxVisiblePages },
    (_, index) => startPage + index,
  );
}

export function SettingsPagination({
  currentPage,
  pageSize,
  totalItems,
  totalPages: totalPagesProp,
  onPageChange,
  maxVisiblePages = 4,
}: SettingsPaginationProps) {
  const { formatMessage, locale } = useIntl();
  const isRTL = locale === "ar";
  const totalPages =
    totalPagesProp ?? Math.max(1, Math.ceil(totalItems / pageSize));

  const visiblePages = useMemo(
    () => getVisiblePages(currentPage, totalPages, maxVisiblePages),
    [currentPage, maxVisiblePages, totalPages],
  );

  if (totalItems === 0) {
    return null;
  }

  const FirstIcon = isRTL
    ? HiMiniChevronDoubleRight
    : HiMiniChevronDoubleLeft;
  const PreviousIcon = isRTL ? HiMiniChevronRight : HiMiniChevronLeft;
  const NextIcon = isRTL ? HiMiniChevronLeft : HiMiniChevronRight;
  const LastIcon = isRTL ? HiMiniChevronDoubleLeft : HiMiniChevronDoubleRight;

  const goToPage = (page: number) => {
    const nextPage = Math.min(Math.max(page, 1), totalPages);
    if (nextPage === currentPage) return;
    onPageChange(nextPage);
  };

  const segmentedButtonClass =
    "flex h-[38px] min-w-[40px] items-center justify-center px-3 text-sm font-medium text-[#374151] tabular-nums transition-colors border-r border-[#DBE1EA] last:border-r-0 disabled:cursor-not-allowed disabled:text-[#9CA3AF]";

  return (
    <div className="border-t-[0.5px] border-[#3C3C434A] bg-[#F9FAFB] px-3 py-3">
      <div
        className={`flex flex-col gap-3 ${
          isRTL
            ? "sm:flex-row-reverse sm:items-center sm:justify-between"
            : "sm:flex-row sm:items-center sm:justify-between"
        }`}
      >
        <div className="overflow-x-auto">
          <div className="inline-flex min-w-max items-stretch overflow-hidden rounded-lg border border-[#DBE1EA] bg-white">
            <button
              type="button"
              onClick={() => goToPage(1)}
              disabled={currentPage === 1}
              className={segmentedButtonClass}
              aria-label={formatMessage({ id: "settings.paginationFirst" })}
            >
              <FirstIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage === 1}
              className={segmentedButtonClass}
              aria-label={formatMessage({ id: "settings.paginationPrevious" })}
            >
              <PreviousIcon className="h-4 w-4" />
            </button>

            {visiblePages.map((page) => {
              const isActive = page === currentPage;

              return (
                <button
                  key={page}
                  type="button"
                  onClick={() => goToPage(page)}
                  aria-current={isActive ? "page" : undefined}
                  className={`${segmentedButtonClass} ${
                    isActive
                      ? "bg-[#E5E7EB] text-[#4F46E5]"
                      : "bg-white hover:bg-[#F3F4F6]"
                  }`}
                >
                  {page}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage === totalPages}
              className={segmentedButtonClass}
              aria-label={formatMessage({ id: "settings.paginationNext" })}
            >
              <NextIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => goToPage(totalPages)}
              disabled={currentPage === totalPages}
              className={segmentedButtonClass}
              aria-label={formatMessage({ id: "settings.paginationLast" })}
            >
              <LastIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        <p className="text-center text-xs font-normal text-[#6B7280] tabular-nums sm:text-sm">
          {formatMessage(
            { id: "settings.paginationSummary" },
            {
              current: currentPage,
              totalPages,
              totalItems,
            },
          )}
        </p>
      </div>
    </div>
  );
}
