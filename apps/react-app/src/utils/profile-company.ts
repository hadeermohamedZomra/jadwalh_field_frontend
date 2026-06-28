import type { ProfileDataApi } from "@/services/types";

/** Display name from profile `company.name`, with legacy `company_name` fallback. */
export function resolveProfileCompanyName(
  profileData: ProfileDataApi | null | undefined,
): string {
  return (
    profileData?.company?.name?.trim() ||
    profileData?.company_name?.trim() ||
    ""
  );
}
