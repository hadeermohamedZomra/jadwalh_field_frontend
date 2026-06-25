import type { ProfileDataApi } from "@/services/types";

type ProfileEmailObject = {
  email?: string;
  value?: string;
};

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

/** True when the signed-in user's email is not verified yet (`is_verified === false`). */
export function isProfileEmailVerificationPending(
  profile: ProfileDataApi | null | undefined,
): boolean {
  if (!profile) return false;
  return profile.is_verified === false;
}

/** Resolves the signed-in user id from profile store / API payload. */
export function resolveProfileUserId(
  profile: ProfileDataApi | null | undefined,
): number | null {
  if (!profile) return null;
  const raw = profile.id ?? (profile as { user_id?: number }).user_id;
  if (raw == null) return null;
  const id = Number(raw);
  return Number.isFinite(id) && id > 0 ? id : null;
}
