import { useState, useEffect, useRef, useCallback } from "react";
import { useIntl } from "react-intl";
import { toast } from "react-toastify";
import { FormProvider, useForm } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";
import {
  settingsService,
  useGetCompanyDetails,
  useSetCompanyDetails,
} from "@/services/settings-service";
import { CompanyDetailsTab } from "./CompanyDetailsTab";
import { BusinessHoursTab } from "./BusinessHoursTab";
import type { CompanyFormData, FormErrors, BusinessHours } from "../../types";
import { RegionalDetails } from "./RegionalDetails";
import {
  getBackendErrorMessage,
  setFormErrorsFromBackend,
} from "@/utils/form-errors";

interface CompanyProfileProps {
  onRegisterSave?: (saveFn: () => Promise<void>) => void;
}

type CompanyProfileFormData = CompanyFormData;

export default function CompanyProfile({
  onRegisterSave,
}: CompanyProfileProps) {
  const { formatMessage } = useIntl();
  const [showBusinessHours, setShowBusinessHours] = useState(true);
  const lastSavedDataRef = useRef<any>(null);

  const [formData, setFormData] = useState<CompanyFormData>({
    company_name: "",
    phone_country_code: "+1",
    phone_national_number: "",
    email: "",
    address_title: "",
    street_1: "",
    city: "",
    province: "",
    short_address: "",
    country: "eg",
    timezone: "Africa/Cairo",
    date_format: "MMM D, YYYY",
    time_format: "12",
    first_day_of_week: "0",
  });

  const [businessHours, setBusinessHours] = useState<BusinessHours>({
    sunday: { is_open: 1, start: "09:00", end: "22:00" },
    monday: { is_open: 1, start: "09:00", end: "22:00" },
    tuesday: { is_open: 1, start: "09:00", end: "22:00" },
    wednesday: { is_open: 1, start: "09:00", end: "22:00" },
    thursday: { is_open: 1, start: "09:00", end: "22:00" },
    friday: { is_open: 0, start: null, end: null },
    saturday: { is_open: 0, start: null, end: null },
  });

  const [errors] = useState<FormErrors>({});
  const { data: companyDetailsData, isLoading: isCompanyDetailsLoading } =
    useGetCompanyDetails();

  const defaultValues: CompanyFormData = {
    company_name: companyDetailsData?.company_profile?.company_name ?? "",
    phone_country_code:
      companyDetailsData?.company_profile?.phone_country_code ?? "+20",
    phone_national_number:
      companyDetailsData?.company_profile?.phone_national_number ?? "",
    email: companyDetailsData?.company_profile?.email ?? "",
    address_title: companyDetailsData?.company_profile?.address_title ?? "",
    street_1: companyDetailsData?.company_profile?.street_1 ?? "",
    city: companyDetailsData?.company_profile?.city ?? "",
    province: companyDetailsData?.company_profile?.province ?? "",
    short_address: companyDetailsData?.company_profile?.short_address ?? "",
    country: companyDetailsData?.regional_settings?.country ?? "",
    timezone: companyDetailsData?.regional_settings?.timezone ?? "",
    date_format: companyDetailsData?.regional_settings?.date_format ?? "",
    time_format: companyDetailsData?.regional_settings?.time_format ?? "",
    first_day_of_week:
      companyDetailsData?.regional_settings?.first_day_of_week ?? "",
  };
  const methods = useForm<CompanyProfileFormData>({
    defaultValues,
  });
  const { handleSubmit, reset, setError, clearErrors } = methods;

  useEffect(() => {
    if (!isCompanyDetailsLoading && companyDetailsData) {
      reset(defaultValues);
    }
  }, [companyDetailsData, isCompanyDetailsLoading, reset]);

  const { mutateAsync: saveCompanyDetails } = useSetCompanyDetails(
    (error: unknown) => {
      const hasFieldErrors = setFormErrorsFromBackend<CompanyProfileFormData>({
        error,
        setError,
        keyPrefixesToStrip: ["company_profile.", "regional_settings."],
      });

      if (hasFieldErrors) {
        document
          .querySelector(".syncfusion-input-has-error, .syncfusion-select-has-error")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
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

  useEffect(() => {
    lastSavedDataRef.current = JSON.stringify({ formData });
  }, []);

  const onSubmit = async (data: CompanyProfileFormData) => {
    clearErrors();
    const savedData = {
      company_profile: {
        company_name: data.company_name,
        phone_country_code: data.phone_country_code,
        phone_national_number: data.phone_national_number,
        email: data.email,
        address_title: data.address_title,
        street_1: data.street_1,
        city: data.city,
        province: data.province,
        short_address: data.short_address,
        is_short_address_verified: false,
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
  };

  const saveFromParent = useCallback(async () => {
    await handleSubmit(
      async (data: CompanyProfileFormData) => {
        await onSubmit(data);
      },
      () => {
        // Validation failed - scroll to first field with error
        document
          .querySelector(
            ".syncfusion-input-has-error, .syncfusion-select-has-error",
          )
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      },
    )();
  }, [handleSubmit, onSubmit]);

  useEffect(() => {
    onRegisterSave?.(saveFromParent);
  }, [onRegisterSave, saveFromParent]);

  return (
    <FormProvider {...methods}>
      <div className="flex gap-5 flex-col">
        <form onSubmit={handleSubmit(onSubmit)} autoComplete="off">
          <div className="flex gap-5 flex-col">
            <CompanyDetailsTab formErrors={errors} />
            <RegionalDetails formErrors={errors} />
          </div>
        </form>
        <BusinessHoursTab
          businessHours={businessHours}
          showBusinessHours={showBusinessHours}
          onBusinessHoursChange={(hours) => {
            setBusinessHours(hours);
          }}
          onShowBusinessHoursChange={(show) => {
            setShowBusinessHours(show);
          }}
        />
      </div>
    </FormProvider>
  );
}
