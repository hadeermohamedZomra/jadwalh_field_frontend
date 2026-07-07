"use client";

import { useTranslations } from "next-intl";
import { useRouter, useParams } from "next/navigation";

export default function NewRequestRoute() {
  const t = useTranslations();
  const router = useRouter();
  const params = useParams();
  const locale = (params?.locale as string) || "en";

  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] p-6">
      <h1 className="text-xl font-semibold text-gray-900 mb-2">
        {t("addRequest.title")}
      </h1>
      <p className="text-gray-500">{t("addRequest.description")}</p>
      <button
        onClick={() => router.push(`/${locale}/requests`)}
        className="mt-4 text-sm text-indigo-600 hover:text-indigo-800 bg-transparent border-none cursor-pointer"
      >
        &larr; {t("requests.back")}
      </button>
    </div>
  );
}
