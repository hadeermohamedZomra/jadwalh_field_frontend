import { useState, useEffect, useCallback, useRef } from "react";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { FormProvider, useForm } from "react-hook-form";
import {
  useGetCompanyDetails,
  useSetCompanyDetails,
} from "@/services/settings-service";
import { useGetTimezone } from "@/services/global-service";
import { CompanyDetailsTab } from "./CompanyDetailsTab";
import { CompanyDetailsSkeleton } from "./CompanyDetailsSkeleton";
import { BusinessHoursTab } from "./BusinessHoursTab";
import type { CompanyFormData, FormErrors } from "../../types";
import { RegionalDetails } from "./RegionalDetails";
import {
  getBackendErrorMessage,
  setFormErrorsFromBackend,
} from "@/utils/form-errors";
import {
  getBrowserDialCode,
  getBrowserRegion,
  getBrowserTimezone,
} from "@jadwalh-field/utils";
import { SyncfusionButton, Modal } from "@jadwalh-field/ui";
import { useNavigate, useBlocker } from "react-router-dom";
import { useSelector } from "react-redux";
import { getPermissions } from "@/store/profile.slice";

type CompanyProfileFormData = CompanyFormData;

export default function CompanyProfile() {
  const { formatMessage } = useIntl();
  const navigate = useNavigate();
  const [errors] = useState<FormErrors>({});
  const [shortAddressValid, setShortAddressValid] = useState<boolean | null>(
    null,
  );
  const { data: companyDetailsData, isLoading: isCompanyDetailsLoading } =
    useGetCompanyDetails();
  const { data: timezonesList } = useGetTimezone();
  const permissions = useSelector(getPermissions);

  // Use browser defaults for phone code, country, and timezone only when backend sends no data (undefined, null, or empty)
  const savedPhoneCode =
    companyDetailsData?.company_profile?.phone_country_code;
  const savedCountry = companyDetailsData?.regional_settings?.country;
  const savedTimezone = companyDetailsData?.regional_settings?.timezone;
  const hasSavedPhoneCode =
    savedPhoneCode != null && String(savedPhoneCode).trim() !== "";
  const hasSavedCountry =
    savedCountry != null && String(savedCountry).trim() !== "";
  const hasSavedTimezone =
    savedTimezone != null && String(savedTimezone).trim() !== "";

  const defaultValues: CompanyFormData = {
    company_name: companyDetailsData?.company_profile?.company_name ?? "",
    phone_country_code: hasSavedPhoneCode
      ? savedPhoneCode
      : getBrowserDialCode(),
    phone_national_number:
      companyDetailsData?.company_profile?.phone_national_number ?? "",
    email: companyDetailsData?.company_profile?.email ?? "",
    cr_number: companyDetailsData?.company_profile?.cr_number ?? "",
    tax_id: companyDetailsData?.company_profile?.tax_id ?? "",
    address_title: companyDetailsData?.company_profile?.address_title ?? "",
    street_1: companyDetailsData?.company_profile?.street_1 ?? "",
    city: companyDetailsData?.company_profile?.city ?? "",
    province: companyDetailsData?.company_profile?.province ?? "",
    short_address: companyDetailsData?.company_profile?.short_address ?? "",
    country: hasSavedCountry ? savedCountry : getBrowserRegion(),
    timezone: hasSavedTimezone ? savedTimezone : getBrowserTimezone(),
    date_format: companyDetailsData?.regional_settings?.date_format ?? "",
    time_format: companyDetailsData?.regional_settings?.time_format ?? "",
    first_day_of_week:
      companyDetailsData?.regional_settings?.first_day_of_week ?? "",
  };
  const methods = useForm<CompanyProfileFormData>({
    defaultValues,
  });
  const {
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState,
    setValue,
    watch,
  } = methods;
  const [formReady, setFormReady] = useState(false);
  const submittedSuccessfullyRef = useRef(false);

  const hasUnsavedChanges = useCallback(() => {
    if (submittedSuccessfullyRef.current) return false;
    return formReady && formState.isDirty;
  }, [formReady, formState.isDirty]);

  const blocker = useBlocker(hasUnsavedChanges);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges()) {
        e.preventDefault();
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    if (!isCompanyDetailsLoading && companyDetailsData) {
      const vals = defaultValues;
      reset(vals);
      setFormReady(true);
    } else {
      setFormReady(false);
    }
  }, [companyDetailsData, isCompanyDetailsLoading, reset]);

  // Auto-set timezone from browser only when backend sent no timezone (main-app parity)
  useEffect(() => {
    if (hasSavedTimezone) return;
    if (timezonesList && !timezonesList?.length) return;
    const currentTimezone = watch("timezone");
    if (currentTimezone != null && String(currentTimezone).trim() !== "")
      return;
    const browserTz = getBrowserTimezone();
    const existsInList = timezonesList && timezonesList?.some((tz) => tz.code === browserTz);
    if (existsInList) {
      setValue("timezone", browserTz);
    }
  }, [timezonesList, hasSavedTimezone, setValue, watch]);

  const { mutateAsync: saveCompanyDetails, isPending: isSavingCompanyDetails } =
    useSetCompanyDetails(
      (error: unknown) => {
      const hasFieldErrors = setFormErrorsFromBackend<CompanyProfileFormData>({
        error,
        setError,
        keyPrefixesToStrip: ["company_profile.", "regional_settings."],
      });
      if (hasFieldErrors) {
        setTimeout(() => {
          document
            .querySelector(
              ".syncfusion-input-has-error, .syncfusion-select-has-error",
            )
            ?.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 100);
        return;
      }

      const fallbackMessage = getBackendErrorMessage(error);
      if (fallbackMessage) {
        toast.error(fallbackMessage);
        return;
      }

      toast.error(formatMessage({ id: "auth.errorGeneric" }));
    });

  const onSubmit = async (
    data: CompanyProfileFormData,
    canSaveShortAddress: boolean,
  ) => {
    clearErrors();
    const savedData = {
      company_profile: {
        company_name: data.company_name,
        phone_country_code: data.phone_country_code,
        phone_national_number: data.phone_national_number,
        email: data.email,
        cr_number: data.cr_number,
        tax_id: data.tax_id,
        address_title: data.address_title,
        street_1: data.street_1,
        city: data.city,
        province: data.province,
        short_address: canSaveShortAddress ? data.short_address : "",
      },
      regional_settings: {
        country: data.country,
        timezone: data.timezone,
        date_format: data.date_format,
        time_format: data.time_format,
        first_day_of_week: data.first_day_of_week,
      },
    };
    await saveCompanyDetails(savedData);
    submittedSuccessfullyRef.current = true;
    reset(data);
    window.location.reload();
  };

  const scrollToFirstError = () => {
    setTimeout(() => {
      document
        .querySelector(
          ".syncfusion-input-has-error, .syncfusion-select-has-error",
        )
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 100);
  };

  const submitHandler = useCallback(
    async (data: CompanyProfileFormData) => {
      const canSaveShortAddress = shortAddressValid === true;

      // if (data.short_address?.trim()) {
      //   if (shortAddressValid !== true) {
      //     setIsSubmitting(true);
      //     try {
      //       const { valid } = await settingsService.validateShortAddress(
      //         data.short_address.trim(),
      //       );
      //       canSaveShortAddress = valid;
      //       setShortAddressValid(valid);
      //       if (!valid) {
      //         setError("short_address", {
      //           type: "manual",
      //           message: formatMessage({
      //             id: "validation.shortAddressInvalid",
      //           }),
      //         });
      //         scrollToFirstError();
      //         return;
      //       }
      //     } catch {
      //       setError("short_address", {
      //         type: "manual",
      //         message: formatMessage({
      //           id: "validation.shortAddressInvalid",
      //         }),
      //       });
      //       scrollToFirstError();
      //       return;
      //     } finally {
      //       setIsSubmitting(false);
      //     }
      //   }
      // }

      await onSubmit(data, canSaveShortAddress);
    },
    [shortAddressValid, setError, formatMessage, onSubmit],
  );

  const handleDiscard = () => {
    if (blocker.state === "blocked") {
      blocker.proceed();
    }
  };

  const handleStay = () => {
    if (blocker.state === "blocked") {
      blocker.reset();
    }
  };

  if (isCompanyDetailsLoading) {
    return <CompanyDetailsSkeleton />;
  }

  return (
    Array.isArray(permissions) &&
    permissions.includes("settings.show") && (
      <FormProvider {...methods}>
        <Modal
          isOpen={blocker.state === "blocked"}
          onClose={handleStay}
          title={formatMessage({ id: "settings.unsavedChangesTitle" })}
          closeOnBackdropClick={false}
          buttons={[
            {
              click: handleStay,
              buttonModel: {
                content: formatMessage({ id: "settings.stay" }),
              },
            },
            {
              click: handleDiscard,
              buttonModel: {
                isPrimary: true,
                cssClass:
                  "bg-black! text-white! hover:bg-black! hover:text-white!",
                content: formatMessage({ id: "settings.discardChanges" }),
              },
            },
          ]}
        >
          <p className="text-[#374151]">
            {formatMessage({ id: "settings.unsavedChangesMessage" })}
          </p>
        </Modal>
        <form
          id="company-profile-form"
          onSubmit={handleSubmit(submitHandler, scrollToFirstError)}
          autoComplete="off"
        >
          <div className="flex gap-5 flex-col">
            <div className="flex gap-5 flex-col p-1">
              <CompanyDetailsTab
                formErrors={errors}
                shortAddressValid={shortAddressValid}
                onShortAddressValidChange={setShortAddressValid}
              />
              <RegionalDetails formErrors={errors} />
            </div>
            <BusinessHoursTab />
            <div className="flex justify-between mb-4">
              {Array.isArray(permissions) &&
                permissions.includes("settings.update") && (
                  <SyncfusionButton
                    type="submit"
                    variant="primary"
                    disabled={isSavingCompanyDetails}
                  >
                    {isSavingCompanyDetails
                      ? formatMessage({ id: "loading" })
                      : formatMessage({ id: "settings.saveChanges" })}
                  </SyncfusionButton>
                )}
              <SyncfusionButton
                type="button"
                variant="outline"
                onClick={() => navigate("/home")}
                disabled={isSavingCompanyDetails}
              >
                {formatMessage({ id: "settings.cancel" })}
              </SyncfusionButton>
            </div>
          </div>
        </form>
      </FormProvider>
    )
  );
}
