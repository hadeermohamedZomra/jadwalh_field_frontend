"use client";

import { useTranslation } from "react-i18next";

export interface ListPageLoadedCountProps {
  loaded: number;
  total?: number;
}

/** Shown at the bottom of infinite-scroll lists (e.g. `20 / 88`). */
export function ListPageLoadedCount({ loaded, total }: ListPageLoadedCountProps) {
  const { t } = useTranslation();

  if (loaded < 1) return null;

  const resolvedTotal = total != null && total > 0 ? total : undefined;

  return (
    <p className="text-center text-xs text-gray-400" aria-live="polite">
      {resolvedTotal != null
        ? t("listPage.loadedCount", { loaded, total: resolvedTotal })
        : t("listPage.loadedCountShort", { loaded })}
    </p>
  );
}
