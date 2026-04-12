import { useEffect, useRef, useState } from "react";
import { useForm, FormProvider, Controller } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import { useNavigate } from "react-router-dom";
import { useIntl } from "react-intl";
import { useDispatch, useSelector } from "react-redux";
import { useMutation } from "@tanstack/react-query";
import { toast } from "react-toastify";
import {
  SyncfusionButton,
  SyncfusionSelect,
  FieldErrorMessage,
} from "@jadwalh-field/ui";
import { authService } from "../../../services/auth-service";
import type { BusinessProfilePayload } from "../../../services/types";
import {
  getRegistration,
  setRegistrationData,
  resetRegistration,
} from "../../../store/registration.slice";
import { getEnumsData } from "../../../store/enums.slice";
import { RegisterStepper } from "./RegisterStepper";
import { AuthBackButton } from "../AuthBackButton";
import { RegistrationCancelButton } from "./RegistrationCancelButton";
import { WorkspaceLoader } from "../../../components/WorkspaceLoader";

/** Fallback when acquisition_source_enum is not yet loaded */
const FALLBACK_REFERRAL_OPTIONS = [
  { value: "social_networks", label: "Social networks" },
  { value: "google", label: "Google" },
  { value: "friend", label: "Friend" },
];

interface FormData {
  referral_source: string;
}

const INITIAL_WAIT_MS = 5000;
const POLL_INTERVAL_MS = 2000;
const POLL_MAX_ATTEMPTS = 15;
const POLL_RETRY_ON_FAIL = 3;
const PROVISIONING_STATUS_READY = 3;

function registrationToPayload(
  registration: ReturnType<typeof getRegistration>,
): BusinessProfilePayload {
  return {
    industry_key: registration.industryKey || "",
    company_name: registration.companyName,
    website_url: registration.companyWebsite || "",
    employee_count: Number(registration.companySize) || 0,
    business_years: Number(registration.yearsInBusiness) || 0,
    onboarding_goal: Number(registration.primaryGoal) || 0,
    onboarding_focus_areas: (registration.focusAreas ?? [])
      .map((x) => Number(x))
      .filter((n) => !Number.isNaN(n)),
    acquisition_source: Number(registration.referralSource) || 0,
  };
}

export function RegisterReferral() {
  const navigate = useNavigate();
  const { formatMessage } = useIntl();
  const dispatch = useDispatch();
  const registration = useSelector(getRegistration);
  const enumsData = useSelector(getEnumsData);
  const [showLoader, setShowLoader] = useState(false);
  const [provisioningReady, setProvisioningReady] = useState(false);
  const pollAttempts = useRef(0);
  const pollFailCount = useRef(0);
  const showLoaderPage = new URLSearchParams(window.location.search).get(
    "showLoaderPage",
  );

  useEffect(() => {
    dispatch(setRegistrationData({ currentStep: 8 }));
  }, [dispatch]);

  const acquisitionSourceEnum = enumsData?.enums?.acquisition_source_enum;
  const referralOptions = (
    acquisitionSourceEnum?.length
      ? acquisitionSourceEnum
      : FALLBACK_REFERRAL_OPTIONS
  ).map((item: { value: string; label: string }) => ({
    value: item.value,
    label: item.label,
  }));


  const methods = useForm<FormData>({
    mode: "onChange",
    defaultValues: { referral_source: registration.referralSource || "" },
  });
  const {
    control,
    handleSubmit,
    clearErrors,
    formState: { errors },
  } = methods;

  const { mutateAsync: submitProfile, isPending } = useMutation({
    mutationFn: (payload: BusinessProfilePayload) =>
      authService.submitBusinessProfile(payload),
    onSuccess: () => {
      dispatch(setRegistrationData({ isComplete: true, provisioningPending: true }));
      setShowLoader(true);
      pollAttempts.current = 0;
      pollFailCount.current = 0;
    },
    onError: (err: unknown) => {
      const e = err as Error & {
        response?: { data?: { message?: string; error?: string } };
      };
      const msg =
        e?.response?.data?.message ??
        e?.response?.data?.error ??
        e?.message ??
        formatMessage({ id: "auth.errorGeneric" });
      toast.error(msg);
    },
  });

  const onSubmit = (data: FormData) => {
    const referralSource = data.referral_source || "other";
    dispatch(setRegistrationData({ referralSource }));
    const payload = registrationToPayload({ ...registration, referralSource });
    submitProfile(payload);
  };

  useEffect(() => {
    if (showLoaderPage === "true") {
      setShowLoader(true);
    }
  }, [showLoaderPage]);

  useEffect(() => {
    if (registration.isComplete && showLoaderPage !== "true") {
      setShowLoader(true);
    }
  }, [registration.isComplete, showLoaderPage]);

  useEffect(() => {
    if (!showLoader) return;

    let cancelled = false;
    let pollTimeoutId: ReturnType<typeof setTimeout>;

    const poll = async () => {
      if (cancelled) return;
      try {
        const result = await authService.checkProvisioningStatus();
        if (cancelled) return;
        if (result.provisioning_status === PROVISIONING_STATUS_READY) {
          setProvisioningReady(true);
          return;
        }
      } catch {
        if (cancelled) return;
        pollFailCount.current += 1;
        if (pollFailCount.current >= POLL_RETRY_ON_FAIL) {
          setShowLoader(false);
          toast.error(formatMessage({ id: "auth.errorGeneric" }));
          return;
        }
      }
      pollAttempts.current += 1;
      if (pollAttempts.current >= POLL_MAX_ATTEMPTS) {
        setShowLoader(false);
        toast.error(formatMessage({ id: "auth.errorGeneric" }));
        return;
      }
      pollTimeoutId = setTimeout(poll, POLL_INTERVAL_MS);
    };

    const startPolling = () => {
      if (cancelled) return;
      poll();
    };

    const initialTimeoutId = setTimeout(startPolling, INITIAL_WAIT_MS);

    return () => {
      cancelled = true;
      clearTimeout(initialTimeoutId);
      clearTimeout(pollTimeoutId);
    };
  }, [showLoader, dispatch, navigate, formatMessage]);

  if (showLoader || showLoaderPage === "true") {
    return (
      <WorkspaceLoader
        provisioningReady={provisioningReady}
        onComplete={() => {
          dispatch(resetRegistration());
          navigate("/", { replace: true });
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6 w-full text-start">
      <RegisterStepper currentStep={7} />
      <div className="flex items-center gap-3">
        <AuthBackButton to="/register/focus" />
        <h2 className="text-xl font-semibold text-gray-900 min-w-0">
          {formatMessage({ id: "auth.referralTitle" })}
        </h2>
      </div>
      <p className="text-sm text-gray-600">
        {formatMessage({ id: "auth.referralDescription" })}
      </p>

      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <div className="min-w-0 w-full">
            <Controller
              name="referral_source"
              control={control}
              rules={{ required: formatMessage({ id: "auth.referralRequired" }) }}
              render={({ field }) => (
                <SyncfusionSelect
                  dataSource={referralOptions}
                  fields={{ text: "label", value: "value" }}
                  value={field.value}
                  error={Boolean(errors.referral_source)}
                  change={(e: { value?: string }) => {
                    const v = (e as { value?: string })?.value ?? "";
                    field.onChange(v);
                    if (v) clearErrors("referral_source");
                  }}
                  placeholder={formatMessage({ id: "auth.howDidYouHear" })}
                />
              )}
            />
            <ErrorMessage
              errors={errors}
              name="referral_source"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <SyncfusionButton
              type="submit"
              variant="primary"
              style={{ minWidth: 120 }}
              disabled={isPending}
            >
              {isPending
                ? formatMessage({ id: "auth.sendingCode" })
                : formatMessage({ id: "auth.finish" })}
            </SyncfusionButton>
            <RegistrationCancelButton />
          </div>
        </form>
      </FormProvider>
    </div>
  );
}
