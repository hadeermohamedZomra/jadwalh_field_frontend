'use client'

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, Loader2 } from "lucide-react";
import { authService } from "@/app/services/auth-service";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const t = useTranslations("auth");
  const router = useRouter();
  const params = useParams();
  const locale = (params?.locale as string) || "en";

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  const sendOtp = useMutation({
    mutationFn: (val: string) => authService.signIn("send", { email: val }),
    onSuccess: (_, val) => {
      sessionStorage.setItem("login_email", val);
      router.push(`/${locale}/login/verify-email`);
    },
    onError: (err: unknown) => {
      const e = err as {
        response?: { data?: { errors?: { email?: string[] }; error?: string; message?: string } };
      };
      const msg =
        e?.response?.data?.errors?.email?.[0] ??
        e?.response?.data?.error ??
        e?.response?.data?.message ??
        t("errorGeneric");
      setError(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!emailRegex.test(email)) {
      setError(t("invalidEmail"));
      return;
    }

    sendOtp.mutate(email);
  };

  return (
    <div className="mx-auto flex w-full max-w-[420px] flex-col gap-6 px-4 py-12">
      <Link
        href={`/${locale}`}
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 no-underline hover:text-gray-700"
      >
        <ArrowLeft size={16} strokeWidth={2} />
        {t("goBack")}
      </Link>

      <div>
        <h1 className="text-[22px] font-bold tracking-tight text-gray-900">
          {t("signIn")}
        </h1>
        <p className="mt-1 text-sm text-gray-500">{t("verifyEmailText")}</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block text-[13px] font-semibold text-gray-700"
          >
            {t("emailPlaceholder")}
          </label>
          <input
            id="login-email"
            type="text"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError("");
            }}
            autoFocus
            className={`h-[42px] w-full rounded-lg border bg-white px-3 text-[14px] text-gray-900 outline-none transition-colors placeholder:text-gray-400 focus:border-[var(--accent-indigo)] focus:ring-2 focus:ring-[var(--accent-indigo)]/20 ${
              error ? "border-red-500" : "border-gray-300"
            }`}
            placeholder={t("emailPlaceholder")}
          />
          {error && (
            <p className="mt-1.5 text-[13px] leading-snug text-red-500">
              {error}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={sendOtp.isPending}
          className="inline-flex h-[42px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--accent-indigo)] px-6 text-[14px] font-semibold text-white transition-colors hover:bg-[var(--accent-indigo)]/90 disabled:opacity-60"
        >
          {sendOtp.isPending && (
            <Loader2 size={16} className="animate-spin" />
          )}
          {sendOtp.isPending ? t("sendingCode") : t("continue")}
        </button>
      </form>
    </div>
  );
}
