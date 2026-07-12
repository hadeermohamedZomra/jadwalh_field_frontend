"use client";

import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { ArrowLeft } from "lucide-react";

export default function NewRequestRoute() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] p-6">
      <h1 className="text-xl font-semibold text-gray-900 mb-2">
        {t("addRequest.title")}
      </h1>
      <p className="text-gray-500">{t("addRequest.description")}</p>
      <button
        onClick={() => router.push('/clienthub/requests')}
        className="mt-4 inline-flex items-center gap-1.5 text-sm text-indigo-600 hover:text-indigo-800 bg-transparent border-none cursor-pointer"
      >
        <ArrowLeft size={16} />
        {t("requests.back")}
      </button>
    </div>
  );
}