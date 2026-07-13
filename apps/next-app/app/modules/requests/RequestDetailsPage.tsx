"use client";

import { useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, MapPin } from "lucide-react";
import { StatusPill } from "@/app/components/StatusPill";
import { Surface } from "@/app/components/Surface";
import { useLayout } from "@/app/contexts/LayoutContext";
import { useTranslation } from "react-i18next";
import { useTenant } from "@/app/hooks/useTenant";

export function RequestDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const requestId = params?.requestId as string;
  const { t } = useTranslation();
  const { path } = useTenant();

  const { setHideSidebar } = useLayout();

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
          <ArrowLeft size={20} strokeWidth={1.8} />
        </button>
        <h1 className="text-[20px] font-bold tracking-tight text-gray-900">
          Request details #{requestId}
        </h1>
        {/* <div className="ml-auto flex items-center gap-2">
          <button className="inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-[13px] font-semibold text-gray-700 transition-colors hover:bg-gray-50">
            Cancel request
          </button>
        </div> */}
      </div>

      <div className="flex flex-col gap-6 ">
        <div className="flex items-center gap-3 bg-white p-4 rounded-lg">
          <span className="flex w-10 h-10 shrink-0 bg-[#efeeff] rounded-[10px] items-center justify-center text-gray-400">
            <MapPin size={18} color="#4f46e5" strokeWidth={1.6} />
          </span>
          <div>
            <div className="text-sm font-semibold text-gray-900">
              Family Villa
            </div>
            <div className="text-[13px] text-gray-500">Al Yasmin, Riyadh</div>
          </div>
        </div>

        <Surface title="Overview">
          <div className="mb-5">
            <StatusPill label="In Review" variant="warning" />
          </div>

          <div className="mb-5 grid grid-cols-3 gap-4">
            <div className="flex flex-col gap-1">
              <div className="text-xs  tracking-[.5px] text-gray-500">
                {t("requestDetails.date")}
              </div>
              <div className="text-sm font-semibold text-gray-900">
                28 Jun 2026
              </div>
            </div>
            <div className="flex flex-col gap-1">
              <div className="text-xs  tracking-[.5px] text-gray-500">
                Sales person
              </div>
              <div className="text-sm font-semibold text-gray-900">
                Khalid Al-Harbi
              </div>
            </div>
          </div>

          <div className="h-px bg-gray-200" />

          <div className="mt-5 text-xs  text-gray-500">
            {t("requestDetails.description")}
          </div>
          <p className="mt-1 mb-5 text-sm leading-6 text-gray-700">
            The split AC unit in the master bedroom runs but barely cools. It
            started two days ago and the outdoor unit makes a buzzing sound.
            Please inspect and refill refrigerant if needed.
          </p>

          <div className="h-px bg-gray-200" />

          <div className="mt-5 text-xs  text-gray-500">
            {t("requestDetails.shareImages")}
          </div>
          <div className="mt-3 flex h-20 items-center justify-center rounded-lg  text-sm text-gray-400">
            {t("requestDetails.noImagesUploaded")}
          </div>
        </Surface>
      </div>
    </div>
  );
}
