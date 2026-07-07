'use client'

import { useTranslations } from "next-intl";
import { useRouter, useParams } from "next/navigation";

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
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#EEEEEE]">
      <div className="flex w-full flex-col items-center">
        <div className="sticky mb-4 top-0 z-10 flex w-full shrink-0 min-h-[64px] border-b-[0.5px] border-[#E5E7EB] bg-[#EEEEEE]">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-0 justify-between py-[15px] w-full max-w-[960px] mx-auto px-4">
            <div className="flex items-center gap-2">
              <button
                onClick={handleBack}
                className="h-5 w-5 shrink-0 cursor-pointer bg-transparent border-none"
              >
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <span className="text-lg font-semibold">
                {t("requests.details.title")} #{requestId}
              </span>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-center justify-center min-h-[400px]">
          <span className="text-sm text-[#6B7280]">
            {t("requests.details.notFound")}
          </span>
        </div>
      </div>
    </div>
  );
}
