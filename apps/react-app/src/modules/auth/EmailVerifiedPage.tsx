import { useEffect } from "react";
import { toast } from "react-toastify";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useIntl } from "react-intl";
import { useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { getAuthTenant } from "@jadwalh-field/utils";
import Logo from "@/assets/svg/logo.svg?react";
import { clientService } from "@/services/client-service";
import { teamService } from "@/services/team-service";
import { selectIsAuthenticated } from "@/store/auth.slice";
import { getProfileData } from "@/store/profile.slice";
import { resolveProfileUserId } from "@/utils/profile-email-verification";

function EmailVerifiedIllustration() {
  return (
    <svg
      width="140"
      height="112"
      viewBox="0 0 140 112"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
      className="mx-auto block"
    >
      <path
        d="M16 34C16 28.4772 20.4772 24 26 24H114C119.523 24 124 28.4772 124 34V78C124 83.5228 119.523 88 114 88H26C20.4772 88 16 83.5228 16 78V34Z"
        fill="#D9EAF8"
        stroke="#A8CCE8"
        strokeWidth="1.5"
      />
      <path
        d="M16 36L70 62L124 36"
        stroke="#6BAEE8"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="84" y="10" width="42" height="42" rx="7" fill="#7BC96F" />
      <circle cx="105" cy="31" r="11" fill="white" />
      <path
        d="M99.5 31L103.5 35L111 26.5"
        stroke="#7BC96F"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function parsePositiveInt(raw: string | null | undefined): number | null {
  if (raw == null || raw.trim() === "") return null;
  const id = Number(raw);
  return Number.isFinite(id) && id > 0 ? id : null;
}

function parseUserIdFromSearchParams(
  searchParams: URLSearchParams,
): number | null {
  for (const key of ["user", "id", "user_id", "userId", "uid"]) {
    const parsed = parsePositiveInt(searchParams.get(key));
    if (parsed != null) return parsed;
  }
  return null;
}

function parseTenantFromSearchParams(
  searchParams: URLSearchParams,
): string | undefined {
  const tenant = searchParams.get("tenant")?.trim();
  return tenant || undefined;
}

function isUnauthorizedError(error: unknown): boolean {
  if (error == null || typeof error !== "object") return false;
  const status = (error as { response?: { status?: number } }).response?.status;
  return status === 401;
}

function extractBackendErrorMessage(error: unknown): string | null {
  if (error == null || typeof error !== "object") return null;
  const data = (error as { response?: { data?: unknown } }).response?.data;
  if (data != null && typeof data === "object" && "error" in data) {
    const msg = (data as Record<string, unknown>).error;
    if (typeof msg === "string" && msg.trim()) return msg.trim();
  }
  return null;
}

async function resolveVerifyEmailUserId(
  searchParams: URLSearchParams,
  profileFromStore: ReturnType<typeof getProfileData>,
  isAuthenticated: boolean,
): Promise<number | null> {
  const fromUrl = parseUserIdFromSearchParams(searchParams);
  if (fromUrl != null) return fromUrl;

  if (!isAuthenticated) return null;

  const fromStore = resolveProfileUserId(profileFromStore);
  if (fromStore != null) return fromStore;

  if (!getAuthTenant()) return null;

  try {
    const profile = await clientService.getProfileData();
    return resolveProfileUserId(profile);
  } catch (error) {
    if (isUnauthorizedError(error)) return null;
    return null;
  }
}

export function EmailVerifiedPage() {
  const intl = useIntl();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const profileData = useSelector(getProfileData);
  const isRtl = intl.locale.startsWith("ar");
  const appName = intl.formatMessage({ id: "auth.emailVerified.appName" });
  const homeHref = isAuthenticated ? "/" : "/login";
  const searchKey = searchParams.toString();
  const returnTo = `${location.pathname}${location.search}`;

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/login", { replace: true, state: { redirectTo: returnTo } });
      return;
    }

    let cancelled = false;

    void (async () => {
      const userId = await resolveVerifyEmailUserId(
        searchParams,
        profileData,
        isAuthenticated,
      );
      const tenant =
        parseTenantFromSearchParams(searchParams) || getAuthTenant() || undefined;

      if (cancelled || userId == null || !tenant) return;

      const token =
        searchParams.get("token")?.trim() ||
        searchParams.get("code")?.trim() ||
        searchParams.get("confirmation_token")?.trim() ||
        undefined;
      const email = searchParams.get("email")?.trim() || undefined;

      try {
        await teamService.verifyEmail(userId, { token, tenant, email });
        if (!cancelled) {
          await queryClient.invalidateQueries({ queryKey: ["profile-data"] });
        }
      } catch (error) {
        if (cancelled) return;
        if (isUnauthorizedError(error)) {
          navigate("/login", { replace: true, state: { redirectTo: returnTo } });
          return;
        }
        const msg = extractBackendErrorMessage(error);
        if (msg) {
          toast.error(msg);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    isAuthenticated,
    navigate,
    profileData,
    queryClient,
    returnTo,
    searchKey,
    searchParams,
  ]);

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div
      className="email-verified-page flex min-h-[var(--app-viewport-height)] flex-col items-center bg-[#f9f9f9] px-4 py-10 sm:py-14"
      dir={isRtl ? "rtl" : "ltr"}
    >
      <div className="mb-8 flex items-center justify-center gap-2.5 text-center sm:mb-10">
        <Logo className="h-8 w-auto shrink-0" />
        <span className="text-center text-[1.35rem] font-bold uppercase tracking-[0.08em] text-[#1a1a1a]">
          {appName}
        </span>
      </div>

      <div className="w-full max-w-[520px] rounded-lg border border-[#e8e8e8] bg-white px-8 py-10 shadow-[0_1px_3px_rgba(0,0,0,0.06)] sm:px-10 sm:py-12">
        <div className="mx-auto flex w-full flex-col items-center">
          <div className="mb-8 flex justify-center">
            <EmailVerifiedIllustration />
          </div>

          <h1 className="w-full text-[1.5rem] font-bold leading-8 text-[#1a1a1a]">
            {intl.formatMessage({ id: "auth.emailVerified.title" })}
          </h1>

          <p className="mt-4 w-full max-w-[420px] text-[15px] leading-6 text-[#555555]">
            {intl.formatMessage({ id: "auth.emailVerified.description" })}
          </p>

          <div className="mt-8 w-full max-w-[420px] space-y-1">
            <p className="text-[15px] font-bold leading-6 text-[#5c7080]">
              {intl.formatMessage({ id: "auth.emailVerified.nextStepTitle" })}
            </p>
            <p className="text-[15px] leading-6 text-[#555555]">
              {intl.formatMessage({
                id: "auth.emailVerified.nextStepDescription",
              })}
            </p>
          </div>

          <div className="mt-10 flex w-full justify-center border-t border-[#e5e5e5] pt-6">
            <Link
              to={homeHref}
              className="text-[15px] font-medium text-[#003366] underline underline-offset-2 hover:text-[#002244]"
            >
              {intl.formatMessage({ id: "auth.emailVerified.returnHome" })}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
