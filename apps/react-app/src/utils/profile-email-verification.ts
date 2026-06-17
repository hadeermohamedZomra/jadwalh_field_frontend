import type { ProfileDataApi } from "@/services/types";

/** Profile / nested email verification: `1` = pending, `2` = verified. */
export const PROFILE_EMAIL_VERIFICATION_STATUS_KEY = {
  Pending: 1,
  Verified: 2,
} as const;

type ProfileEmailObject = {
  email?: string;
  value?: string;
  status?: string;
  status_key?: number;
  status_value?: string;
};

function isPendingStatusValue(value: string | undefined): boolean {
  return value?.trim().toLowerCase() === "pending";
}

/** Resolve the user's email address from profile (string or nested object). */
export function resolveProfileEmailAddress(
  profile: ProfileDataApi | null | undefined,
): string {
  if (!profile) return "";
  const raw = profile.email as unknown;
  if (typeof raw === "string") return raw.trim();
  if (raw && typeof raw === "object") {
    const obj = raw as ProfileEmailObject;
    const value = obj.email ?? obj.value;
    if (typeof value === "string") return value.trim();
  }
  return "";
}

/** True when the signed-in user's email is not verified yet. */
export function isProfileEmailVerificationPending(
  profile: ProfileDataApi | null | undefined,
): boolean {
  if (!profile) return false;

  const email = resolveProfileEmailAddress(profile);
  if (!email) return false;

  if (typeof profile.email_status_key === "number") {
    return (
      profile.email_status_key === PROFILE_EMAIL_VERIFICATION_STATUS_KEY.Pending
    );
  }

  if (isPendingStatusValue(profile.email_status_value)) {
    return true;
  }

  if (profile.email_verified === false) {
    return true;
  }

  const rawEmail = profile.email as unknown;
  if (rawEmail && typeof rawEmail === "object") {
    const nested = rawEmail as ProfileEmailObject;
    if (typeof nested.status_key === "number") {
      return (
        nested.status_key === PROFILE_EMAIL_VERIFICATION_STATUS_KEY.Pending
      );
    }
    if (isPendingStatusValue(nested.status_value) || isPendingStatusValue(nested.status)) {
      return true;
    }
  }

  return false;
}
