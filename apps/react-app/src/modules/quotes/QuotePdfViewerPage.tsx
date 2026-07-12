import { useEffect, useMemo, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useIntl } from "react-intl";
import { FiAlertTriangle, FiLoader } from "react-icons/fi";
import {
  fetchQuotePdfAsBlob,
  QuotePdfError,
  useViewQuoteById,
} from "@/services/quote-service";

function resolveLanguage(searchParams: URLSearchParams): string {
  const fromQuery = searchParams.get("lang");
  if (fromQuery) return fromQuery;
  return localStorage.getItem("lang") ?? "";
}

function getErrorReasonKey(error: unknown): string {
  if (!(error instanceof QuotePdfError)) {
    return "quotes.pdf.error.generic";
  }
  if (error.status === 401 || error.status === 403) {
    return "quotes.pdf.error.unauthorized";
  }
  if (error.status === 404) {
    return "quotes.pdf.error.notFound";
  }
  if (error.status >= 500) {
    return "quotes.pdf.error.server";
  }
  return "quotes.pdf.error.generic";
}

export function QuotePdfViewerPage() {
  const intl = useIntl();
  const { quoteId } = useParams<{ quoteId: string }>();
  const [searchParams] = useSearchParams();
  const lang = resolveLanguage(searchParams);

  const numericId = quoteId != null && quoteId !== "" ? Number(quoteId) : NaN;
  const validId =
    Number.isFinite(numericId) && numericId > 0 ? numericId : undefined;

  const { data: quote } = useViewQuoteById(validId);

  const {
    data: blob,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ["quotes", "pdf", validId, lang],
    queryFn: ({ signal }) => fetchQuotePdfAsBlob(validId!, lang, signal),
    enabled: validId != null,
    retry: false,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
  });

  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blob) {
      setObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(blob);
    setObjectUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [blob]);

  useEffect(() => {
    const num = quote?.number?.toString();
    if (!num) return;
    const previousTitle = document.title;
    document.title = num;
    return () => {
      document.title = previousTitle;
    };
  }, [quote?.number]);

  const errorReasonKey = useMemo(
    () =>
      validId == null ? "quotes.pdf.error.notFound" : getErrorReasonKey(error),
    [error, validId],
  );
  const showLoading =
    validId != null &&
    !isError &&
    (isLoading || isFetching || objectUrl == null);

  if (showLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-white">
        <FiLoader
          className="animate-spin text-[#6B7280]"
          size={32}
          aria-hidden
        />
        <span className="sr-only">
          {intl.formatMessage({ id: "quotes.pdf.loading" })}
        </span>
      </div>
    );
  }

  if (validId == null || isError) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#F3F4F6] p-6">
        <div className="w-full max-w-md rounded-xl border border-[#E5E7EB] bg-white p-8 text-center shadow-sm">
          <FiAlertTriangle
            className="mx-auto mb-4 text-[#F59E0B]"
            size={40}
            aria-hidden
          />
          <h1 className="mb-2 text-lg font-semibold text-[#111827]">
            {intl.formatMessage({ id: "quotes.pdf.errorTitle" })}
          </h1>
          <p className="mb-6 text-sm text-[#6B7280]">
            {intl.formatMessage({ id: errorReasonKey })}
          </p>
          <button
            type="button"
            className="inline-flex h-9 items-center justify-center rounded-lg border border-[#D1D5DB] bg-white px-4 text-sm font-medium text-[#111827] shadow-sm hover:bg-[#F9FAFB] disabled:opacity-60"
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            {intl.formatMessage({ id: "quotes.pdf.retry" })}
          </button>
        </div>
      </div>
    );
  }

  if (objectUrl) {
    return (
      <iframe
        key={objectUrl}
        title={intl.formatMessage({ id: "quotes.detail.previewAsClient" })}
        src={objectUrl}
        className="h-screen w-screen border-0"
      />
    );
  }

  return null;
}
