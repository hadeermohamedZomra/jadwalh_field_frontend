import { useEffect, useState } from "react";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { useIntl } from "react-intl";
import { useMutation } from "@tanstack/react-query";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import {
  FieldErrorMessage,
  Modal,
  SyncfusionButton,
  SyncfusionOtpInput,
} from "@jadwalh-field/ui";
import { authService } from "@/services/auth-service";
import type { VerifyOtpInputs } from "@/services/types";
import { setAuth } from "@/store/auth.slice";

type VerifyEmailStep = "prompt" | "otp";

interface OtpForm {
  otp: string;
}

export interface VerifyEmailPromptModalProps {
  isOpen: boolean;
  email: string;
  onClose: () => void;
  onVerified: () => void;
}

export function VerifyEmailPromptModal({
  isOpen,
  email,
  onClose,
  onVerified,
}: VerifyEmailPromptModalProps) {
  const intl = useIntl();
  const dispatch = useDispatch();
  const [step, setStep] = useState<VerifyEmailStep>("prompt");

  const methods = useForm<OtpForm>({
    mode: "onSubmit",
    defaultValues: { otp: "" },
  });
  const {
    control,
    handleSubmit,
    formState: { errors },
    setError,
    clearErrors,
    reset,
  } = methods;

  useEffect(() => {
    if (!isOpen) {
      setStep("prompt");
      reset({ otp: "" });
      clearErrors();
    }
  }, [isOpen, reset, clearErrors]);

  const { mutateAsync: sendOtp, isPending: isSendingOtp } = useMutation({
    mutationFn: (targetEmail: string) =>
      authService.signIn("send", { email: targetEmail }),
  });

  const { mutateAsync: resendOtp, isPending: isResendingOtp } = useMutation({
    mutationFn: () => authService.signIn("resend", { email }),
    onSuccess: () => {
      toast.success(intl.formatMessage({ id: "auth.resendCodeCompleted" }));
    },
    onError: (err: unknown) => {
      const e = err as {
        response?: { data?: { errors?: { email?: string[] } } };
      };
      setError("otp", {
        message:
          e?.response?.data?.errors?.email?.[0] ??
          intl.formatMessage({ id: "auth.errorGeneric" }),
      });
    },
  });

  const { mutateAsync: verifyOtp, isPending: isVerifyingOtp } = useMutation({
    mutationFn: (data: VerifyOtpInputs) => authService.verifyOtp(data),
    onSuccess: (data) => {
      const tenant = data.user?.tenants?.[0]?.tenant ?? null;
      if (data.token) {
        dispatch(setAuth({ token: data.token, tenant }));
      }
      onVerified();
      onClose();
    },
    onError: (err: unknown) => {
      const e = err as {
        response?: {
          data?: {
            errors?: { otp?: string[]; code?: string[] };
            error?: string;
          };
        };
      };
      const errs = e?.response?.data?.errors;
      const msg =
        errs?.otp?.[0] ??
        errs?.code?.[0] ??
        e?.response?.data?.error ??
        intl.formatMessage({ id: "auth.errorGeneric" });
      setError("otp", { message: msg });
    },
  });

  const handleVerifyNow = async () => {
    if (!email.trim()) return;
    try {
      await sendOtp(email);
      setStep("otp");
    } catch {
      toast.error(intl.formatMessage({ id: "auth.errorGeneric" }));
    }
  };

  const handleOtpSubmit = (data: OtpForm) => {
    verifyOtp({ email, otp: data.otp });
  };

  const isBusy = isSendingOtp || isVerifyingOtp || isResendingOtp;

  const promptFooter = (
    <>
      <SyncfusionButton variant="outline" onClick={onClose} disabled={isBusy}>
        {intl.formatMessage({ id: "cancel" })}
      </SyncfusionButton>
      <SyncfusionButton
        variant="primary"
        className="client-form-header-primary-accent"
        onClick={() => void handleVerifyNow()}
        disabled={isBusy || !email.trim()}
      >
        {isSendingOtp
          ? intl.formatMessage({ id: "auth.sendingCode" })
          : intl.formatMessage({ id: "auth.verifyEmailPrompt.verifyNow" })}
      </SyncfusionButton>
    </>
  );

  const otpFooter = (
    <>
      <SyncfusionButton variant="outline" onClick={onClose} disabled={isBusy}>
        {intl.formatMessage({ id: "cancel" })}
      </SyncfusionButton>
      <SyncfusionButton
        variant="primary"
        className="client-form-header-primary-accent"
        onClick={() => void handleSubmit(handleOtpSubmit)()}
        disabled={isBusy}
      >
        {isVerifyingOtp
          ? intl.formatMessage({ id: "auth.verifying" })
          : intl.formatMessage({ id: "auth.verifyAndContinue" })}
      </SyncfusionButton>
    </>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (isBusy) return;
        onClose();
      }}
      title={
        step === "prompt"
          ? intl.formatMessage({ id: "auth.verifyEmailPrompt.title" })
          : intl.formatMessage({ id: "auth.confirmEmailTitle" })
      }
      maxWidth="520px"
      closeButtonLabel={intl.formatMessage({ id: "cancel" })}
      footer={step === "prompt" ? promptFooter : otpFooter}
    >
      {step === "prompt" ? (
        <p className="text-sm text-[#374151]">
          {intl.formatMessage({ id: "auth.verifyEmailPrompt.description" })}
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-[#374151]">
            {intl.formatMessage({ id: "auth.enterOTPText" }, { email })}
          </p>

          <p className="text-sm text-[#6B7280]">
            {intl.formatMessage({ id: "auth.resendCodeText" })}{" "}
            <button
              type="button"
              className="font-medium text-[#111827] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              onClick={() => {
                clearErrors("otp");
                void resendOtp();
              }}
              disabled={isResendingOtp}
            >
              {isResendingOtp
                ? intl.formatMessage({ id: "auth.sendingCode" })
                : intl.formatMessage({ id: "auth.resendCodeLink" })}
            </button>
          </p>

          <FormProvider {...methods}>
            <form
              className="flex flex-col gap-2"
              onSubmit={handleSubmit(handleOtpSubmit)}
            >
              <Controller
                name="otp"
                control={control}
                rules={{
                  required: intl.formatMessage({ id: "auth.otpRequired" }),
                  pattern: {
                    value: /^\d{3}$/,
                    message: intl.formatMessage({ id: "auth.otpInvalid" }),
                  },
                }}
                render={({ field }) => (
                  <SyncfusionOtpInput
                    length={3}
                    value={field.value}
                    onChange={(value) => {
                      field.onChange(value);
                      clearErrors("otp");
                    }}
                    onFocus={() => clearErrors("otp")}
                    placeholder="_"
                    error={!!errors.otp}
                    aria-label={intl.formatMessage(
                      { id: "auth.enterOTPText" },
                      { email: "" },
                    )}
                    className="w-full"
                  />
                )}
              />
              <ErrorMessage
                errors={errors}
                name="otp"
                render={({ message }) => (
                  <FieldErrorMessage message={message} className="mt-0" />
                )}
              />
            </form>
          </FormProvider>
        </div>
      )}
    </Modal>
  );
}
