import { useState } from "react";
import { useIntl } from "react-intl";
import { FiCheckCircle } from "react-icons/fi";
import type { CompanyFormData, FormErrors } from "../../types";
import { Controller, useFormContext } from "react-hook-form";
import { ErrorMessage } from "@hookform/error-message";
import {
  SyncfusionInput,
  FieldErrorMessage,
  PhoneInput,
  SyncfusionButton,
  mapCountriesToPhoneOptions,
} from "@jadwalh-field/ui";
import { getBrowserDialCode } from "@jadwalh-field/utils";
import { useCountries } from "@/services/auth-service";
import { FORM_REGEX_VALIDATORS } from "@/constants/FormConstants";
import { useMediaQuery } from "usehooks-ts";
import { settingsService } from "@/services/settings-service";

interface CompanyDetailsTabProps {
  formErrors: FormErrors;
  shortAddressValid?: boolean | null;
  onShortAddressValidChange?: (valid: boolean | null) => void;
}

type CompanyProfileFormData = CompanyFormData;

export function CompanyDetailsTab({
  formErrors: _formErrors,
  shortAddressValid = null,
  onShortAddressValidChange,
}: CompanyDetailsTabProps) {
  const { formatMessage } = useIntl();
  const isMobile = useMediaQuery("(max-width: 1000px)");
  const { data: countriesList } = useCountries();
  const phoneCountryOptions = mapCountriesToPhoneOptions(countriesList ?? []);
  const [isCheckingAddress, setIsCheckingAddress] = useState(false);

  const {
    control,
    clearErrors,
    formState: { errors: formErrors },
    getValues,
    setError,
  } = useFormContext<CompanyProfileFormData>();

  const handleCheckAddress = async () => {
    const address = getValues("short_address")?.trim();
    if (!address) return;
    onShortAddressValidChange?.(null);
    setIsCheckingAddress(true);
    try {
      const { valid } = await settingsService.validateShortAddress(address);
      onShortAddressValidChange?.(valid);
      if (!valid) {
        setError("short_address", {
          type: "manual",
          message: formatMessage({ id: "validation.shortAddressInvalid" }),
        });
      } else {
        clearErrors("short_address");
      }
    } catch {
      onShortAddressValidChange?.(false);
      setError("short_address", {
        type: "manual",
        message: formatMessage({ id: "validation.shortAddressInvalid" }),
      });
    } finally {
      setIsCheckingAddress(false);
    }
  };

  return (
    <div
      className={`${isMobile ? "w-full" : "w-[630px] max-w-[630px]"} bg-white rounded-lg ring-[0.5px] ring-[#3C3C434A]`}
    >
      {/* Profile Picture and Title */}
      <div className="flex items-center px-4 gap-4 relative rounded-t-lg bg-[#F9FAFB] border-b-[0.5px] border-[#3C3C434A]">
        <h2 className={`text-lg font-medium text-[#111827] py-[12px]`}>
          {formatMessage({ id: "settings.companyDetails" })}
        </h2>
      </div>

      {/* Company Details Form */}
      <div className="flex flex-col gap-4">
        <div className="p-4 flex flex-col gap-5">
          {/* Company Name */}
          <div>
            <Controller
              name="company_name"
              control={control}
              rules={{
                minLength: {
                  value: 2,
                  message: formatMessage({ id: "validation.companyNameMin" }),
                },
                maxLength: {
                  value: 100,
                  message: formatMessage({ id: "validation.companyNameMax" }),
                },
              }}
              render={({ field }) => (
                <SyncfusionInput
                  placeholder={formatMessage({
                    id: "settings.companyNamePlaceholder",
                  })}
                  label={formatMessage({ id: "settings.companyName" })}
                  value={field.value}
                  change={(e: { value?: string }) =>
                    field.onChange((e as { value?: string })?.value ?? "")
                  }
                  focus={() => clearErrors("company_name")}
                  error={!!formErrors.company_name}
                  maxLength={100}
                  minLength={2}
                />
              )}
            />
            <ErrorMessage
              errors={formErrors}
              name="company_name"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>

          {/* CR Number */}
          <div>
            <Controller
              name="cr_number"
              control={control}
              render={({ field }) => (
                <SyncfusionInput
                  label={formatMessage({ id: "settings.crNumber" })}
                  placeholder={formatMessage({
                    id: "settings.crNumberPlaceholder",
                  })}
                  value={field.value}
                  change={(e: { value?: string }) =>
                    field.onChange((e as { value?: string })?.value ?? "")
                  }
                  focus={() => clearErrors("cr_number")}
                  error={!!formErrors.cr_number}
                />
              )}
            />
            <ErrorMessage
              errors={formErrors}
              name="cr_number"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>

          {/* Tax ID Number */}
          <div>
            <Controller
              name="tax_id"
              control={control}
              render={({ field }) => (
                <SyncfusionInput
                  label={formatMessage({ id: "settings.taxId" })}
                  placeholder={formatMessage({
                    id: "settings.taxIdPlaceholder",
                  })}
                  value={field.value}
                  change={(e: { value?: string }) =>
                    field.onChange((e as { value?: string })?.value ?? "")
                  }
                  focus={() => clearErrors("tax_id")}
                  error={!!formErrors.tax_id}
                />
              )}
            />
            <ErrorMessage
              errors={formErrors}
              name="tax_id"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>

          {/* Phone Number */}
          <div>
            <Controller
              name="phone_country_code"
              control={control}
              render={({ field: codeField }) => (
                <Controller
                  name="phone_national_number"
                  control={control}
                  rules={{
                    pattern: {
                      value: FORM_REGEX_VALIDATORS.validPhoneNumber,
                      message: formatMessage({
                        id: "phoneInvalidFormat",
                      }),
                    },
                  }}
                  render={({ field: numberField }) => (
                    <PhoneInput
                      label={formatMessage({ id: "settings.phoneNumber" })}
                      countryCode={codeField.value ?? getBrowserDialCode()}
                      onCountryCodeChange={codeField.onChange}
                      phoneNumber={numberField.value ?? ""}
                      onPhoneNumberChange={numberField.onChange}
                      countryOptions={phoneCountryOptions}
                      numberPlaceholder={formatMessage({
                        id: "settings.phoneNumberPlaceholder",
                      })}
                      onNumberFocus={() => clearErrors("phone_national_number")}
                      error={!!formErrors.phone_national_number}
                    />
                  )}
                />
              )}
            />
            <ErrorMessage
              errors={formErrors}
              name="phone_national_number"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>

          {/* Email Address */}
          <div>
            <Controller
              name="email"
              control={control}
              rules={{
                pattern: {
                  value: FORM_REGEX_VALIDATORS.validEmail,
                  message: formatMessage({
                    id: "emailInvalidFormat",
                  }),
                },
              }}
              render={({ field }) => (
                <SyncfusionInput
                  type="text"
                  label={formatMessage({ id: "settings.email" })}
                  placeholder={formatMessage({
                    id: "settings.emailPlaceholder",
                  })}
                  value={field.value}
                  change={(e: { value?: string }) =>
                    field.onChange((e as { value?: string })?.value ?? "")
                  }
                  focus={() => clearErrors("email")}
                  error={!!formErrors.email}
                />
              )}
            />
            <ErrorMessage
              errors={formErrors}
              name="email"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>

          <h2 className="text-lg font-medium text-[#111827]">
            {formatMessage({ id: "settings.address" })}
          </h2>
          {/* Address Section */}
          <div>
            <Controller
              name="address_title"
              control={control}
              rules={{
                minLength: {
                  value: 5,
                  message: formatMessage({ id: "validation.streetMin" }),
                },
              }}
              render={({ field }) => (
                <SyncfusionInput
                  label={formatMessage({ id: "settings.addressTitle" })}
                  placeholder={formatMessage({
                    id: "settings.addressTitlePlaceholder",
                  })}
                  minLength={5}
                  value={field.value}
                  change={(e: { value?: string }) =>
                    field.onChange((e as { value?: string })?.value ?? "")
                  }
                  focus={() => clearErrors("address_title")}
                  error={!!formErrors.address_title}
                />
              )}
            />
            <ErrorMessage
              errors={formErrors}
              name="address_title"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>

          {/* Street_1 */}
          <div>
            <Controller
              name="street_1"
              control={control}
              render={({ field }) => (
                <SyncfusionInput
                  placeholder={formatMessage({
                    id: "settings.street1Placeholder",
                  })}
                  label={formatMessage({ id: "settings.street1" })}
                  value={field.value}
                  change={(e: { value?: string }) => {
                    field.onChange((e as { value?: string })?.value ?? "");
                    clearErrors("street_1");
                  }}
                  focus={() => clearErrors("street_1")}
                  error={!!formErrors.street_1}
                />
              )}
            />
            <ErrorMessage
              errors={formErrors}
              name="street_1"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>

          <div className="flex gap-2 w-full">
            {/* City */}
            <div className="w-1/2">
              <Controller
                name="city"
                control={control}
                rules={{
                  pattern: {
                    value: FORM_REGEX_VALIDATORS.textOnly,
                    message: formatMessage({
                      id: "validation.cityName",
                    }),
                  },
                }}
                render={({ field }) => (
                  <SyncfusionInput
                    placeholder={formatMessage({
                      id: "settings.cityPlaceholder",
                    })}
                    label={formatMessage({ id: "settings.city" })}
                    value={field.value}
                    change={(e: { value?: string }) => {
                      field.onChange((e as { value?: string })?.value ?? "");
                      clearErrors("city");
                    }}
                    focus={() => clearErrors("city")}
                    error={!!formErrors.city}
                  />
                )}
              />
              <ErrorMessage
                errors={formErrors}
                name="city"
                render={({ message }) => (
                  <FieldErrorMessage message={message} className="mt-1" />
                )}
              />
            </div>

            {/* Province */}
            <div className="w-1/2">
              <Controller
                name="province"
                control={control}
                rules={{
                  pattern: {
                    value: FORM_REGEX_VALIDATORS.textOnly,
                    message: formatMessage({
                      id: "validation.provinceName",
                    }),
                  },
                }}
                render={({ field }) => (
                  <SyncfusionInput
                    placeholder={formatMessage({
                      id: "settings.provincePlaceholder",
                    })}
                    label={formatMessage({ id: "settings.province" })}
                    value={field.value}
                    change={(e: { value?: string }) => {
                      field.onChange((e as { value?: string })?.value ?? "");
                      clearErrors("province");
                    }}
                    focus={() => clearErrors("province")}
                    error={!!formErrors.province}
                  />
                )}
              />
              <ErrorMessage
                errors={formErrors}
                name="province"
                render={({ message }) => (
                  <FieldErrorMessage message={message} className="mt-1" />
                )}
              />
            </div>
          </div>

          {/* Short Address */}
          <div>
            <div className="flex gap-2 items-start">
              <div className="flex-1 min-w-0">
                <Controller
                  name="short_address"
                  control={control}
                  render={({ field }) => (
                    <SyncfusionInput
                      placeholder={formatMessage({
                        id: "settings.shortAddressPlaceholder",
                      })}
                      label={formatMessage({ id: "settings.shortAddress" })}
                      value={field.value}
                      change={(e: { value?: string }) => {
                        const val = (e as { value?: string })?.value ?? "";
                        field.onChange(val);
                        onShortAddressValidChange?.(null);
                        clearErrors("short_address");
                      }}
                      focus={() => clearErrors("short_address")}
                      error={!!formErrors.short_address}
                    />
                  )}
                />
              </div>
              <SyncfusionButton
                type="button"
                variant="primary"
                onClick={handleCheckAddress}
                disabled={
                  isCheckingAddress || !getValues("short_address")?.trim()
                }
                style={{ marginTop: 24 }}
              >
                {isCheckingAddress
                  ? formatMessage({ id: "loading" })
                  : formatMessage({ id: "settings.checkAddress" })}
              </SyncfusionButton>
              {shortAddressValid === true && (
                <FiCheckCircle
                  className="text-green-500 flex-shrink-0 mt-9"
                  size={24}
                  aria-hidden
                />
              )}
            </div>
            <ErrorMessage
              errors={formErrors}
              name="short_address"
              render={({ message }) => (
                <FieldErrorMessage message={message} className="mt-1" />
              )}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
