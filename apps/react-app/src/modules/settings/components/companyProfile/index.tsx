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
    phone_code: "+1",
    phone_number: "",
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

  const [errors, setErrors] = useState<FormErrors>({});
  const { data: companyDetailsData, isLoading: isCompanyDetailsLoading } =
    useGetCompanyDetails();



  const defaultValues: CompanyFormData = {
    company_name: companyDetailsData?.company_name ?? "",
    phone_code: companyDetailsData?.phone_code ?? "+20",
    phone_number: companyDetailsData?.phone_number ?? "",
    email: companyDetailsData?.email ?? "",
    address_title: companyDetailsData?.address_title ?? "",
    street_1: companyDetailsData?.street_1 ?? "",
    city: companyDetailsData?.city ?? "",
    province: companyDetailsData?.province ?? "",
    short_address: companyDetailsData?.short_address ?? "",
    country: companyDetailsData?.country ?? "eg",
    timezone: companyDetailsData?.timezone ?? "Africa/Cairo",
    date_format: companyDetailsData?.date_format ?? "MMM D, YYYY",
    time_format: companyDetailsData?.time_format ?? "12",
    first_day_of_week: companyDetailsData?.first_day_of_week ?? "0",
  };
  const methods = useForm<CompanyProfileFormData>({
    defaultValues,
  });
  const { handleSubmit, reset } = methods;



  useEffect(() => {
    if (!isCompanyDetailsLoading && companyDetailsData) {
      reset(defaultValues);
    }
  }, [companyDetailsData, isCompanyDetailsLoading, reset]);

  const { mutateAsync: saveCompanyDetails } = useSetCompanyDetails(
    (error: any) => {
      toast.error(formatMessage({ id: "settings.companyDetailsSaveFailed" }));
    },
    () => {
      toast.success(formatMessage({ id: "settings.companyDetailsSaved" }));
    },
  );
  
  useEffect(() => {
    lastSavedDataRef.current = JSON.stringify({ formData });
  }, []);

  const onSubmit = async (data: CompanyProfileFormData) => {
    await saveCompanyDetails(data);
  };

  const saveFromParent = useCallback(async () => {
    await handleSubmit(
      async (data: CompanyProfileFormData) => {
        await onSubmit(data);
      },
      () => {
        // Validation failed - scroll to first field with error
        document
          .querySelector(".syncfusion-input-has-error, .syncfusion-select-has-error")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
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
