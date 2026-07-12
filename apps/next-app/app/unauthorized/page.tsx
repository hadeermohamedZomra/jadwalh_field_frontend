"use client";

import { useTranslation } from "react-i18next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldX } from "lucide-react";

export default function UnauthorizedPage() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#EEEEEE] px-4">
      <div className="flex w-full max-w-md flex-col items-center text-center">
        <div className="mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-red-50 ring-1 ring-red-100">
          <ShieldX className="h-12 w-12 text-[#DC2626]" strokeWidth={1.5} />
        </div>

        <h1 className="text-3xl font-bold text-[#111827]">
          {t("unauthorized.title")}
        </h1>

        <p className="mt-3 text-base leading-relaxed text-[#6B7280]">
          {t("unauthorized.description")}
        </p>

        <div className="mt-8 flex flex-col gap-3 w-full sm:flex-row sm:justify-center">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#D1D5DB] bg-white px-5 py-2.5 text-sm font-medium text-[#374151] shadow-sm transition-colors hover:bg-[#F9FAFB] cursor-pointer"
          >
            {t("unauthorized.goBack")}
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#000000] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1F2937] no-underline"
          >
            {t("unauthorized.goHome")}
          </Link>
        </div>
      </div>
    </div>
  );
}
