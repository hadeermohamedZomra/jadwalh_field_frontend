import { useState, useEffect, useCallback, useRef } from "react";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { FormProvider, useForm } from "react-hook-form";
import {
  useGetCompanyDetails,
  useSetCompanyDetails,
  useGetFinanceAccounts,
} from "@/services/settings-service";
import { useGetTimezone } from "@/services/global-service";
import { CompanyDetailsTab } from "./CompanyDetailsTab";
import { CompanyDetailsSkeleton } from "./CompanyDetailsSkeleton";
import { BusinessHoursTab } from "./BusinessHoursTab";
import FinanceAccountsSection from "./FinanceAccountsSection";
import type { CompanyFormData, FinanceAccount, FormErrors } from "../../types";
import { RegionalDetails } from "./RegionalDetails";
import { TaxSettingsSection } from "./TaxSettingsSection";
import {
  normalizeTaxRatesFromApi,
  normalizeTaxGroupsFromApi,
  buildCompanyProfileTaxPayload,
  defaultTaxIdFromTaxLists,
} from "./taxFormNormalize";
import {
  getBackendErrorMessage,
  setFormErrorsFromBackend,
} from "@/utils/form-errors";
import {
  getBrowserDialCode,
  getBrowserRegion,
  getBrowserTimezone,
} from "@jadwalh-field/utils";
import { Modal } from "@jadwalh-field/ui";
import { useBlocker } from "react-router-dom";
import { useSelector } from "react-redux";
import { getPermissions } from "@/store/profile.slice";

type CompanyProfileFormData = CompanyFormData;

export default function CompanyProfile() {
  const { formatMessage } = useIntl();
  const [errors] = useState<FormErrors>({});
  const [shortAddressValid, setShortAddressValid] = useState<boolean | null>(
    null,
  );
  const { data: companyDetailsData, isLoading: isCompanyDetailsLoading } =
    useGetCompanyDetails();
  const { data: financeAccountsFromApi } = useGetFinanceAccounts();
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

  const taxRatesForForm = normalizeTaxRatesFromApi(
    companyDetailsData?.company_profile?.tax_rates,
  );
  const taxGroupsForForm = normalizeTaxGroupsFromApi(
    companyDetailsData?.company_profile?.tax_groups,
    taxRatesForForm,
  );

  const taxSummary = companyDetailsData?.tax;
  const taxIdNameFromSummary =
    taxSummary?.tax_id_name ?? companyDetailsData?.company_profile?.tax_id_name;
  const taxIdFromSummary =
    taxSummary?.tax_id ?? companyDetailsData?.company_profile?.tax_id;
  const defaultTaxIdFromSummary =
    taxSummary?.default_tax_id ??
    defaultTaxIdFromTaxLists(taxRatesForForm, taxGroupsForForm);

  const defaultFinanceAccounts: FinanceAccount[] =
    financeAccountsFromApi?.length
      ? financeAccountsFromApi
      : (companyDetailsData?.finance_accounts ?? [
          {
            client_id: "sys-bank",
            title_en: "Bank Account",
            title_ar: "حساب بنكي",
            account_type: "bank" as const,
            is_system: true,
          },
          {
            client_id: "sys-cash",
            title_en: "Cash Account",
            title_ar: "حساب نقدي",
            account_type: "cash" as const,
            is_system: true,
          },
        ]);

  const defaultValues: CompanyFormData = {
    company_name_en: companyDetailsData?.company_profile?.company_name_en ?? "",
    company_name_ar: companyDetailsData?.company_profile?.company_name_ar ?? "",
    phone_country_code: hasSavedPhoneCode
      ? savedPhoneCode
      : getBrowserDialCode(),
    phone_national_number:
      companyDetailsData?.company_profile?.phone_national_number ?? "",
    email: companyDetailsData?.company_profile?.email ?? "",
    cr_number: companyDetailsData?.company_profile?.cr_number ?? "",
    tax_id_name: taxIdNameFromSummary ?? "",
    tax_id: taxIdFromSummary ?? "",
    default_tax_id: defaultTaxIdFromSummary,
    tax_rates: taxRatesForForm,
    tax_groups: taxGroupsForForm,
    finance_accounts: defaultFinanceAccounts,
    address_title_en:
      companyDetailsData?.company_profile?.address_title_en ?? "",
    address_title_ar:
      companyDetailsData?.company_profile?.address_title_ar ?? "",
    street_1_en: companyDetailsData?.company_profile?.street_1_en ?? "",
    street_1_ar: companyDetailsData?.company_profile?.street_1_ar ?? "",
    city_en: companyDetailsData?.company_profile?.city_en ?? "",
    city_ar: companyDetailsData?.company_profile?.city_ar ?? "",
    province_en: companyDetailsData?.company_profile?.province_en ?? "",
    province_ar: companyDetailsData?.company_profile?.province_ar ?? "",
    short_address: companyDetailsData?.company_profile?.short_address ?? "",
    vat_number: companyDetailsData?.company_profile?.vat_number ?? "",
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
      if (!formState.isDirty) {
        reset(defaultValues);
      }
      setFormReady(true);
    } else {
      setFormReady(false);
    }
  }, [
    companyDetailsData,
    isCompanyDetailsLoading,
    financeAccountsFromApi,
    reset,
    formState.isDirty,
  ]);

  // Auto-set timezone from browser only when backend sent no timezone (main-app parity)
  useEffect(() => {
    if (hasSavedTimezone) return;
    if (timezonesList && !timezonesList?.length) return;
    const currentTimezone = watch("timezone");
    if (currentTimezone != null && String(currentTimezone).trim() !== "")
      return;
    const browserTz = getBrowserTimezone();
    const existsInList =
      timezonesList && timezonesList?.some((tz) => tz.code === browserTz);
    if (existsInList) {
      setValue("timezone", browserTz);
    }
  }, [timezonesList, hasSavedTimezone, setValue, watch]);

  const { mutateAsync: saveCompanyDetails } = useSetCompanyDetails(
    (error: unknown) => {
      const hasFieldErrors = setFormErrorsFromBackend<CompanyProfileFormData>({
        error,
        setError,
        keyPrefixesToStrip: [
          "company_profile.",
          "Company_profile.",
          "regional_settings.",
          "Regional_settings.",
          "tax.",
          "taxes.",
        ],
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
    },
  );

  const onSubmit = async (
    data: CompanyProfileFormData,
    canSaveShortAddress: boolean,
  ) => {
    clearErrors();
    const savedData = {
      company_profile: {
        company_name_en: data.company_name_en,
        company_name_ar: data.company_name_ar,
        phone_country_code: data.phone_country_code,
        phone_national_number: data.phone_national_number,
        email: data.email,
        cr_number: data.cr_number,
        address_title_en: data.address_title_en,
        address_title_ar: data.address_title_ar,
        street_1_en: data.street_1_en,
        street_1_ar: data.street_1_ar,
        city_en: data.city_en,
        city_ar: data.city_ar,
        province_en: data.province_en,
        province_ar: data.province_ar,
        short_address: canSaveShortAddress ? data.short_address : "",
        vat_number: data.vat_number,
      },
      tax: buildCompanyProfileTaxPayload(data),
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
          <div className="flex gap-5 flex-col mb-4">
            <div className="flex gap-5 flex-col p-0.5">
              <CompanyDetailsTab
                formErrors={errors}
                shortAddressValid={shortAddressValid}
                onShortAddressValidChange={setShortAddressValid}
              />
              <TaxSettingsSection />
              <FinanceAccountsSection />
              <RegionalDetails formErrors={errors} />
            </div>
            <BusinessHoursTab />
          </div>
        </form>
      </FormProvider>
    )
  );
}
