import { useState } from "react";
import { useIntl } from "react-intl";
import { FiCheckCircle } from "react-icons/fi";
import type { CompanyFormData, FormErrors } from "../../types";
import {
  Controller,
  useFormContext,
  type Path,
  type RegisterOptions,
} from "react-hook-form";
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

type CompanyFieldName = Path<CompanyProfileFormData>;

type CompanyFieldRules = Omit<
  RegisterOptions<CompanyProfileFormData, CompanyFieldName>,
  "valueAsNumber" | "valueAsDate" | "setValueAs" | "disabled"
>;

interface BilingualFieldRowProps {
  enName: CompanyFieldName;
  arName: CompanyFieldName;
  enLabel: string;
  arLabel: string;
  enPlaceholder?: string;
  arPlaceholder?: string;
  enRules?: CompanyFieldRules;
  arRules?: CompanyFieldRules;
}

function BilingualFieldRow({
  enName,
  arName,
  enLabel,
  arLabel,
  enPlaceholder,
  arPlaceholder,
  enRules,
  arRules,
}: BilingualFieldRowProps) {
  const {
    control,
    clearErrors,
    formState: { errors: formErrors },
  } = useFormContext<CompanyProfileFormData>();
  const isMobile = useMediaQuery("(max-width: 1000px)");

  return (
    <div className={isMobile ? "flex flex-col gap-4" : "flex gap-2 w-full"}>
      <div className={isMobile ? "w-full" : "w-1/2 min-w-0"}>
        <Controller
          name={enName}
          control={control}
          rules={enRules}
          render={({ field }) => (
            <SyncfusionInput
              placeholder={enPlaceholder}
              label={enLabel}
              value={field.value}
              change={(e: { value?: string }) =>
                field.onChange((e as { value?: string })?.value ?? "")
              }
              focus={() => clearErrors(enName)}
              error={!!formErrors[enName]}
            />
          )}
        />
        <ErrorMessage
          errors={formErrors}
          name={enName}
          render={({ message }) => (
            <FieldErrorMessage message={message} className="mt-1" />
          )}
        />
      </div>
      <div className={isMobile ? "w-full" : "w-1/2 min-w-0"}>
        <Controller
          name={arName}
          control={control}
          rules={arRules}
          render={({ field }) => (
            <SyncfusionInput
              placeholder={arPlaceholder}
              label={arLabel}
              value={field.value}
              change={(e: { value?: string }) =>
                field.onChange((e as { value?: string })?.value ?? "")
              }
              focus={() => clearErrors(arName)}
              error={!!formErrors[arName]}
            />
          )}
        />
        <ErrorMessage
          errors={formErrors}
          name={arName}
          render={({ message }) => (
            <FieldErrorMessage message={message} className="mt-1" />
          )}
        />
      </div>
    </div>
  );
}

export function CompanyDetailsTab({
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

  const requiredRule = {
    required: formatMessage({ id: "requiredField" }),
  };

  const companyNameEnRules = {
    ...requiredRule,
    minLength: {
      value: 2,
      message: formatMessage({ id: "validation.companyNameMin" }),
    },
    maxLength: {
      value: 100,
      message: formatMessage({ id: "validation.companyNameMax" }),
    },
  };

  const companyNameArRules = {
    ...requiredRule,
    maxLength: {
      value: 100,
      message: formatMessage({ id: "validation.companyNameMax" }),
    },
  };

  const addressTitleEnRules = {
    ...requiredRule,
    minLength: {
      value: 5,
      message: formatMessage({ id: "validation.streetMin" }),
    },
  };

  const cityRules = {
    ...requiredRule,
    pattern: {
      value: FORM_REGEX_VALIDATORS.textOnly,
      message: formatMessage({ id: "validation.cityName" }),
    },
  };

  const provinceRules = {
    ...requiredRule,
    pattern: {
      value: FORM_REGEX_VALIDATORS.textOnly,
      message: formatMessage({ id: "validation.provinceName" }),
    },
  };

  const vatNumberRules = {
    ...requiredRule,
    maxLength: {
      value: 100,
      message: formatMessage({ id: "validation.maxLength100" }),
    },
  };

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
          <BilingualFieldRow
            enName="company_name_en"
            arName="company_name_ar"
            enLabel={formatMessage({ id: "settings.companyNameEn" })}
            arLabel={formatMessage({ id: "settings.companyNameAr" })}
            enPlaceholder={formatMessage({
              id: "settings.companyNameEnPlaceholder",
            })}
            arPlaceholder={formatMessage({
              id: "settings.companyNameArPlaceholder",
            })}
            enRules={companyNameEnRules}
            arRules={companyNameArRules}
          />

          {/* VAT Number */}
          <div>
            <Controller
              name="vat_number"
              control={control}
              rules={vatNumberRules}
              render={({ field }) => (
                <SyncfusionInput
                  placeholder={formatMessage({
                    id: "settings.vatNumberPlaceholder",
                  })}
                  label={formatMessage({ id: "settings.vatNumber" })}
                  value={field.value}
                  maxLength={100}
                  change={(e: { value?: string }) =>
                    field.onChange((e as { value?: string })?.value ?? "")
                  }
                  focus={() => clearErrors("vat_number")}
                  error={!!formErrors.vat_number}
                />
              )}
            />
            <ErrorMessage
              errors={formErrors}
              name="vat_number"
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
          <BilingualFieldRow
            enName="address_title_en"
            arName="address_title_ar"
            enLabel={formatMessage({ id: "settings.addressTitleEn" })}
            arLabel={formatMessage({ id: "settings.addressTitleAr" })}
            enPlaceholder={formatMessage({
              id: "settings.addressTitleEnPlaceholder",
            })}
            arPlaceholder={formatMessage({
              id: "settings.addressTitleArPlaceholder",
            })}
            enRules={addressTitleEnRules}
            arRules={requiredRule}
          />

          <BilingualFieldRow
            enName="street_1_en"
            arName="street_1_ar"
            enLabel={formatMessage({ id: "settings.street1En" })}
            arLabel={formatMessage({ id: "settings.street1Ar" })}
            enPlaceholder={formatMessage({
              id: "settings.street1EnPlaceholder",
            })}
            arPlaceholder={formatMessage({
              id: "settings.street1ArPlaceholder",
            })}
            enRules={requiredRule}
            arRules={requiredRule}
          />

          <BilingualFieldRow
            enName="city_en"
            arName="city_ar"
            enLabel={formatMessage({ id: "settings.cityEn" })}
            arLabel={formatMessage({ id: "settings.cityAr" })}
            enPlaceholder={formatMessage({
              id: "settings.cityEnPlaceholder",
            })}
            arPlaceholder={formatMessage({
              id: "settings.cityArPlaceholder",
            })}
            enRules={cityRules}
            arRules={requiredRule}
          />

          <BilingualFieldRow
            enName="province_en"
            arName="province_ar"
            enLabel={formatMessage({ id: "settings.provinceEn" })}
            arLabel={formatMessage({ id: "settings.provinceAr" })}
            enPlaceholder={formatMessage({
              id: "settings.provinceEnPlaceholder",
            })}
            arPlaceholder={formatMessage({
              id: "settings.provinceArPlaceholder",
            })}
            enRules={provinceRules}
            arRules={requiredRule}
          />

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
