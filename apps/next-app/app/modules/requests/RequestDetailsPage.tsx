'use client'

import { useTranslations } from "next-intl";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, MapPin } from "lucide-react";
import { StatusPill } from "@/app/components/StatusPill";
import { Surface } from "@/app/components/Surface";

export function RequestDetailsPage() {
  const t = useTranslations();
  const router = useRouter();
  const params = useParams();
  const requestId = params?.requestId as string;
  const locale = (params?.locale as string) || "en";

  const handleBack = () => {
    router.push(`/${locale}/requests`);
  };

  return (
    <div className="mx-auto w-full max-w-[860px] p-4">
      <div className="mb-6 flex items-center gap-3">
        <button
          onClick={handleBack}
          aria-label="Back"
          className="flex size-9 items-center justify-center rounded-lg text-gray-700 hover:bg-gray-100 bg-transparent border-none cursor-pointer shrink-0"
        >
          <ArrowLeft size={20} strokeWidth={1.8} />
        </button>
        <h1 className="text-[22px] font-bold tracking-tight text-gray-900">
          {t("requests.details.title")} #{requestId}
        </h1>
        <div className="ml-auto flex items-center gap-2">
          <button className="inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-[13px] font-semibold text-gray-700 transition-colors hover:bg-gray-50">
            Cancel request
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <span className="flex size-[18px] shrink-0 items-center justify-center text-gray-400">
            <MapPin size={18} strokeWidth={1.6} />
          </span>
          <div>
            <div className="text-sm font-semibold text-gray-900">Family Villa</div>
            <div className="text-[13px] text-gray-500">Al Yasmin, Riyadh</div>
          </div>
        </div>

        <Surface title="Overview">
          <div className="mb-5">
            <StatusPill label="In Review" variant="warning" />
          </div>

          <div className="mb-5 grid grid-cols-3 gap-4">
            <div className="flex flex-col gap-1">
              <div className="text-[11px] font-bold uppercase tracking-[.5px] text-gray-400">Request ID</div>
              <div className="text-sm font-semibold text-gray-900">REQ-3092</div>
            </div>
            <div className="flex flex-col gap-1">
              <div className="text-[11px] font-bold uppercase tracking-[.5px] text-gray-400">Date</div>
              <div className="text-sm font-semibold text-gray-900">28 Jun 2026</div>
            </div>
            <div className="flex flex-col gap-1">
              <div className="text-[11px] font-bold uppercase tracking-[.5px] text-gray-400">Sales person</div>
              <div className="text-sm font-semibold text-gray-900">Khalid Al-Harbi</div>
            </div>
          </div>

          <div className="h-px bg-gray-200" />

          <div className="mt-5 text-sm font-semibold text-gray-900">Description</div>
          <p className="mt-1 text-sm leading-6 text-gray-600">
            The split AC unit in the master bedroom runs but barely cools. It started two days ago and the outdoor unit makes a buzzing sound. Please inspect and refill refrigerant if needed.
          </p>

          <div className="h-px bg-gray-200" />

          <div className="mt-5 text-sm font-semibold text-gray-900">Share images of the work to be done</div>
          <div className="mt-3 flex h-20 items-center justify-center rounded-lg border-2 border-dashed border-gray-300 text-sm text-gray-400">
            No images uploaded
          </div>
        </Surface>
      </div>
    </div>
  );
}
