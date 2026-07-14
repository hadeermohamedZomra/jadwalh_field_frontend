"use client";

import { useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, ArrowRight, MapPin } from "lucide-react";
import { StatusPill } from "@/app/components/StatusPill";
import type { StatusPillVariant } from "@/app/components/StatusPill";
import { Surface } from "@/app/components/Surface";
import { useLayout } from "@/app/contexts/LayoutContext";
import { useTranslation } from "react-i18next";
import { useLang } from "@/app/contexts/LangContext";
import { useTenant } from "@/app/hooks/useTenant";
import { useServiceRequestDetail } from "@/app/services";
import { RequestDetailSkeleton } from "./RequestDetailSkeleton";

const statusVariantMap: Record<number, StatusPillVariant> = {
  1: "default",
  2: "success",
  3: "success",
  4: "info",
  5: "danger",
  6: "warning",
  7: "default",
  8: "info",
};

export function RequestDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const requestId = params?.requestId as string;
  const { t } = useTranslation();
  const { path } = useTenant();
  const { isRTL } = useLang();

  const { setHideSidebar } = useLayout();
  const { data: request, isPending } = useServiceRequestDetail(requestId);

  console.log(request, "request");

  useEffect(() => {
    setHideSidebar(true);
    return () => setHideSidebar(false);
  }, [setHideSidebar]);

  const handleBack = () => {
    router.push(path("/clienthub/requests"));
  };

  return (
    <div className="mx-auto w-full max-w-[720px] p-4 md:py-8 md:px-0">
      <div className="mb-6 flex items-center gap-3">
        <button
          onClick={handleBack}
          aria-label="Back"
          className="flex size-8 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 bg-transparent border-none cursor-pointer shrink-0"
        >
          {isRTL ? (
            <ArrowRight size={20} strokeWidth={1.8} />
          ) : (
            <ArrowLeft size={20} strokeWidth={1.8} />
          )}
        </button>
        <h1 className="text-[20px] font-bold tracking-tight text-gray-900">
          {isPending ? (
            <span className="inline-block h-5 w-48 animate-pulse rounded bg-gray-200" />
          ) : (
            (request?.title ?? t("requestDetails.date"))
          )}
        </h1>
      </div>

      <div className="flex flex-col gap-6 ">
        {isPending ? (
          <RequestDetailSkeleton />
        ) : request ? (
          <>
            <div className="flex items-center gap-3 bg-white p-4 rounded-lg">
              <span className="flex w-10 h-10 shrink-0 bg-[#efeeff] rounded-[10px] items-center justify-center text-gray-400">
                <MapPin size={18} color="#4f46e5" strokeWidth={1.6} />
              </span>
              <div>
                <div className="text-sm font-semibold text-gray-900">
                  {request.address.title}
                </div>
                <div className="text-[13px] text-gray-500">
                  {`${request.address.street} ${request.address.city} ${request.address.province}`}
                </div>
              </div>
            </div>

            <Surface title={t("requests.details.overview")}>
              <div className="mb-5">
                <StatusPill
                  label={request.status_value}
                  variant={statusVariantMap[request.status_key] ?? "default"}
                />
              </div>

              <div className="mb-5 grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <div className="text-xs tracking-[.5px] text-gray-500">
                    {t("requestDetails.date")}
                  </div>
                  <div className="text-sm font-semibold text-gray-900">
                    {request.assessment_date || "—"}
                  </div>
                </div>
              </div>

              <div className="h-px bg-gray-200" />

              <div className="mt-5 text-xs text-gray-500">
                {t("requestDetails.description")}
              </div>
              <p className="mt-1 mb-5 text-sm leading-6 text-gray-700">
                {request.description || "—"}
              </p>

              <div className="h-px bg-gray-200" />

              <div className="mt-5 text-xs text-gray-500">
                {t("requestDetails.shareImages")}
              </div>
              {request.attachments && request.attachments.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {request.attachments.map((a) => (
                    <img
                      key={a.url}
                      src={a.url}
                      alt={a.name}
                      className="size-20 rounded-lg object-cover"
                    />
                  ))}
                </div>
              ) : (
                <div className="mt-3 flex h-20 items-center justify-center rounded-lg text-sm text-gray-400">
                  {t("requestDetails.noImagesUploaded")}
                </div>
              )}
            </Surface>
          </>
        ) : null}
      </div>
    </div>
  );
}
