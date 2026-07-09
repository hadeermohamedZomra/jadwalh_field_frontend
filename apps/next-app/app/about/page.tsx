"use client";

import { useTranslation } from "react-i18next";
import Link from "next/link";

export default function AboutPage() {
  const { t } = useTranslation();

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
      <main className="flex min-h-screen w-full max-w-3xl flex-col items-center justify-between py-32 px-16 bg-white dark:bg-black sm:items-start">
        <h1 className="text-3xl font-semibold text-black dark:text-zinc-50">
          {t("nav.about")}
        </h1>
        <p className="mt-4 text-lg leading-8 text-zinc-600 dark:text-zinc-400">
          This is the About page of the Next.js application.
        </p>
        <nav className="mt-8 flex gap-4">
          <Link
            href="/"
            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
          >
            {t("nav.home")}
          </Link>
          <Link
            href="/contact"
            className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
          >
            {t("nav.contact")}
          </Link>
        </nav>
      </main>
    </div>
  );
}