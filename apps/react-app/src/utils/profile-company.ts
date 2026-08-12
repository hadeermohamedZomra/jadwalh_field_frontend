import type { ProfileDataApi } from "@/services/types";
import { getLangState } from "@/store/lang.slice";
import { store } from "@/store/store";

function resolveLocale(locale?: string): string {
  return locale ?? getLangState(store.getState()).lang ?? "ar";
}

/** Display name from profile `company.name`, localized (`name_ar` in Arabic, `name_en` in English), with legacy `company_name` fallback. */
export function resolveProfileCompanyName(
  profileData: ProfileDataApi | null | undefined,
  locale?: string,
): string {
  const company = profileData?.company;
  const isArabic = resolveLocale(locale).startsWith("ar");
  const localized = isArabic ? company?.name_ar : company?.name_en;
  return (
    localized?.trim() ||
    company?.name?.trim() ||
    ""
  );
}
