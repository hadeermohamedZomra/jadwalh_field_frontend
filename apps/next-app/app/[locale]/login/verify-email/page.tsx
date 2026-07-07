'use client'

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, Loader2 } from "lucide-react";
import { authService } from "@/app/services/auth-service";

export default function VerifyEmailPage() {
  const t = useTranslations("auth");
  const router = useRouter();
  const params = useParams();
  const locale = (params?.locale as string) || "en";

  const loginPath = `/${locale}/login`;
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const stored =
      typeof window !== "undefined"
        ? sessionStorage.getItem("login_email")
        : null;
    if (stored) setEmail(stored);
  }, []);

  const verifyOtp = useMutation({
    mutationFn: () => authService.verifyOtp({ email, otp: code }),
    onSuccess: () => {
      sessionStorage.removeItem("login_email");
      router.push(`/${locale}/requests`);
    },
    onError: (err: unknown) => {
      const e = err as {
        response?: { data?: { errors?: { otp?: string[]; code?: string[] }; error?: string; message?: string } };
      };
      const errs = e?.response?.data?.errors;
      const msg =
        errs?.otp?.[0] ??
        errs?.code?.[0] ??
        e?.response?.data?.error ??
        e?.response?.data?.message ??
        t("errorGeneric");
      setError(msg);
    },
  });

  const handleResend = () => {
    setCode("");
    setError("");
  };

  if (!email) {
    return (
      <div className="mx-auto flex w-full max-w-[420px] flex-col items-center gap-4 px-4 py-12 text-center">
        <p className="text-sm text-gray-500">{t("noEmailFound")}</p>
        <Link
          href={loginPath}
          className="text-sm font-semibold text-gray-900 no-underline hover:underline"
        >
          {t("goBack")}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[420px] flex-col gap-6 px-4 py-12">
      <Link
        href={loginPath}
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 no-underline hover:text-gray-700"
      >
        <ArrowLeft size={16} strokeWidth={2} />
        {t("goBack")}
      </Link>

      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-gray-900">
          {t("confirmEmailTitle")}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {t("enterOTPText", { email })}
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setError("");
          verifyOtp.mutate();
        }}
        className="flex flex-col gap-5"
      >
        <div>
          <label
            htmlFor="verify-code"
            className="mb-1.5 block text-[13px] font-semibold text-gray-700"
          >
            {t("otpRequired")}
          </label>
          <input
            id="verify-code"
            type="text"
            inputMode="numeric"
            maxLength={3}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, ""));
              if (error) setError("");
            }}
            autoFocus
            className={`h-[52px] w-full rounded-lg border bg-white text-center text-[24px] tracking-[0.3em] text-gray-900 outline-none transition-colors placeholder:text-gray-300 focus:border-[var(--accent-indigo)] focus:ring-2 focus:ring-[var(--accent-indigo)]/20 ${
              error ? "border-red-500" : "border-gray-300"
            }`}
            placeholder="---"
          />
          {error && (
            <p className="mt-2 text-center text-[13px] font-medium text-red-500">
              {error}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={verifyOtp.isPending}
          className="inline-flex h-[42px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--accent-indigo)] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[var(--accent-indigo)]/90 disabled:opacity-60"
        >
          {verifyOtp.isPending && (
            <Loader2 size={16} className="animate-spin" />
          )}
          {verifyOtp.isPending ? t("verifying") : t("verifyAndContinue")}
        </button>
      </form>

      <div className="text-center text-sm text-gray-500">
        <p>
          {t("resendCodeText")}{" "}
          <button
            type="button"
            onClick={handleResend}
            className="cursor-pointer border-none bg-transparent p-0 text-sm font-semibold text-gray-900 underline hover:no-underline"
          >
            {t("resendCodeLink")}
          </button>
        </p>
      </div>

      <div className="text-center text-sm text-gray-500">
        {t("changeEmail")}{" "}
        <Link
          href={loginPath}
          className="font-semibold text-gray-900 no-underline hover:underline"
        >
          {t("changeEmailLink")}
        </Link>
      </div>
    </div>
  );
}
