import { useMemo } from "react";
import { useIntl } from "react-intl";
import {
  PhoneInput,
  SyncfusionCheckbox,
  SyncfusionDatePicker,
  SyncfusionFieldRadio,
  SyncfusionInput,
  SyncfusionSwitch,
  mapCountriesToPhoneOptions,
} from "@jadwalh-field/ui";
import { FileUpload, type UploadedFile } from "@/app/components/FileUpload";
import { useCountries } from "@/app/services/countries-service";
import type { HydratedBuilderQuestion } from "@/app/modules/form-builder-shared/form-builder-hydrate";
import { FormQuestionType } from "@/app/modules/form-builder-shared/form-question-type-enum";
import {
  AddressFieldKey,
  resolveAddressFieldEntries,
  type AddressFieldKeyValue,
} from "@/app/modules/form-builder-shared/form-builder-address-settings";
import {
  LiveDropdownMultiField,
  LiveDropdownSingleField,
} from "@/app/modules/form-builder-shared/FormBuilderDropdownFields";
import {
  PublicProductsField,
  type PublicProductsFieldProps,
} from "./PublicProductsField";
import {
  PublicBookingField,
  type PublicBookingFieldProps,
} from "./PublicBookingField";
import type {
  PublicAddressValue,
  PublicAreaValue,
  PublicAnswer,
  PublicEmailValue,
  PublicPhoneValue,
  PublicBookingValue,
  PublicProductSelection,
} from "./public-form-values";

const IMAGE_MAX_FILES = 10;

export interface PublicFormQuestionFieldProps {
  question: HydratedBuilderQuestion;
  value: PublicAnswer;
  onChange: (value: PublicAnswer) => void;
  error?: string | null;
}

export function PublicFormQuestionField({
  question,
  value,
  onChange,
  error = null,
}: PublicFormQuestionFieldProps) {
  const intl = useIntl();
  const ph = (id: string) => intl.formatMessage({ id });

  switch (question.type) {
    case FormQuestionType.Email: {
      const email = (value as PublicEmailValue) ?? { value: "", marketingConsent: false };
      return (
        <div className="flex flex-col gap-2">
          <SyncfusionInput
            fullWidth
            type="email"
            value={email.value}
            error={error != null}
            placeholder={ph("settings.requestsBookings.preview.emailPlaceholder")}
            change={(e: { value?: string }) =>
              onChange({ ...email, value: String(e.value ?? "") })
            }
          />
          <SyncfusionCheckbox
            checked={email.marketingConsent}
            change={(checked) => onChange({ ...email, marketingConsent: checked })}
            label={intl.formatMessage({
              id: "settings.requestsBookings.emailMarketingConsent",
            })}
          />
        </div>
      );
    }

    case FormQuestionType.Phone: {
      const phone = (value as PublicPhoneValue) ?? {
        countryCode: "",
        number: "",
        smsConsent: false,
      };
      return (
        <ControlledPhoneField
          value={phone}
          onChange={onChange}
          error={error}
        />
      );
    }

    case FormQuestionType.Address:
      return (
        <ControlledAddressField
          question={question}
          value={(value as PublicAddressValue) ?? {}}
          onChange={(address) => onChange(address)}
          error={error != null}
        />
      );

    case FormQuestionType.FirstName:
    case FormQuestionType.LastName:
    case FormQuestionType.CompanyName:
    case FormQuestionType.ShortAnswer:
    case FormQuestionType.LeadSource:
      return (
        <SyncfusionInput
          fullWidth
          error={error != null}
          value={String(value ?? "")}
          placeholder={
            question.type === FormQuestionType.CompanyName
              ? ph("settings.requestsBookings.preview.companyPlaceholder")
              : ph("settings.requestsBookings.preview.textPlaceholder")
          }
          change={(e: { value?: string }) => onChange(String(e.value ?? ""))}
        />
      );

    case FormQuestionType.LongAnswer:
      return (
        <textarea
          rows={5}
          value={String(value ?? "")}
          placeholder={ph("settings.requestsBookings.preview.textareaPlaceholder")}
          onChange={(e) => onChange(e.target.value)}
          className={`form-builder-long-answer-preview w-full min-h-[120px] resize-y rounded-lg border bg-[#F9FAFB] px-3 py-3 text-sm leading-[22px] text-[#111827] placeholder:text-[#9CA3AF] placeholder:leading-[22px] outline-none focus:border-[#060606] focus:bg-white ${
            error != null ? "border-[#F87171]" : "border-[#D1D5DB]"
          }`}
        />
      );

    case FormQuestionType.Numerical:
      return (
        <SyncfusionInput
          fullWidth
          type="number"
          error={error != null}
          value={String(value ?? "")}
          placeholder={ph("settings.requestsBookings.preview.numberPlaceholder")}
          change={(e: { value?: string }) => onChange(String(e.value ?? ""))}
        />
      );

    case FormQuestionType.DropdownSingle:
      return (
        <LiveDropdownSingleField
          options={question.options}
          placeholder={ph("settings.requestsBookings.preview.selectPlaceholder")}
          value={value != null ? String(value) : undefined}
          onChange={(id) => onChange(id)}
        />
      );

    case FormQuestionType.DropdownMultiple:
      return (
        <LiveDropdownMultiField
          options={question.options}
          placeholder={ph("settings.requestsBookings.preview.chooseOptions")}
          value={Array.isArray(value) ? value.map(String) : []}
          onChange={(ids) => onChange(ids)}
        />
      );

    case FormQuestionType.Checkbox: {
      const selectedIds = Array.isArray(value) ? value.map(String) : [];
      if (question.options.length === 0) {
        return (
          <SyncfusionCheckbox
            checked={selectedIds.length > 0}
            change={(checked) => onChange(checked ? [""] : [])}
            label={question.questionTitle}
          />
        );
      }
      return (
        <div className="flex flex-col gap-2">
          {question.options.map((opt) => (
            <SyncfusionCheckbox
              key={opt.id}
              checked={selectedIds.includes(opt.id)}
              change={(checked) =>
                onChange(
                  checked
                    ? [...selectedIds, opt.id]
                    : selectedIds.filter((id) => id !== opt.id),
                )
              }
              label={opt.label}
            />
          ))}
        </div>
      );
    }

    case FormQuestionType.Radio:
      return (
        <div className="flex flex-col gap-2">
          {question.options.map((opt) => (
            <SyncfusionFieldRadio
              key={opt.id}
              name={`public-radio-${question.id}`}
              value={opt.id}
              label={opt.label}
              checked={String(value ?? "") === opt.id}
              change={(id) => onChange(id)}
            />
          ))}
        </div>
      );

    case FormQuestionType.YesNo:
      return (
        <SyncfusionSwitch
          checked={value === true}
          change={() => onChange(value !== true)}
        />
      );

    case FormQuestionType.Date:
      return (
        <SyncfusionDatePicker
          value={String(value ?? "")}
          error={error != null}
          placeholder={ph("settings.requestsBookings.preview.datePlaceholder")}
          className="w-full"
          change={(date) => onChange(date)}
        />
      );

    case FormQuestionType.Area: {
      const area = (value as PublicAreaValue) ?? { length: "", width: "", unit: "" };
      const areaError = error != null;
      return (
        <div className="grid grid-cols-1 gap-3 @sm:grid-cols-3">
          <SyncfusionInput
            fullWidth
            type="number"
            error={areaError && String(area.length ?? "").trim() === ""}
            label={ph("settings.requestsBookings.preview.areaLength")}
            placeholder="0"
            value={area.length}
            change={(e: { value?: string }) =>
              onChange({ ...area, length: String(e.value ?? "") })
            }
          />
          <SyncfusionInput
            fullWidth
            type="number"
            error={areaError && String(area.width ?? "").trim() === ""}
            label={ph("settings.requestsBookings.preview.areaWidth")}
            placeholder="0"
            value={area.width}
            change={(e: { value?: string }) =>
              onChange({ ...area, width: String(e.value ?? "") })
            }
          />
          <SyncfusionInput
            fullWidth
            error={areaError && String(area.unit ?? "").trim() === ""}
            label={ph("settings.requestsBookings.preview.areaUnit")}
            placeholder={ph("settings.requestsBookings.preview.areaUnitPlaceholder")}
            value={area.unit}
            change={(e: { value?: string }) =>
              onChange({ ...area, unit: String(e.value ?? "") })
            }
          />
        </div>
      );
    }

    case FormQuestionType.UploadImages: {
      const files = Array.isArray(value) ? (value as unknown as UploadedFile[]) : [];
      const uploadSettings =
        question.settings && typeof question.settings === "object"
          ? (question.settings as Record<string, unknown>)
          : {};
      const maxFileMb = Number(uploadSettings.max_file_mb) || 50;
      return (
        <FileUpload
          allowedTypes={["image"]}
          maxFiles={IMAGE_MAX_FILES}
          maxFileSize={maxFileMb * 1024 * 1024}
          maxFileSizeLabel={intl.formatMessage(
            { id: "settings.requestsBookings.preview.uploadMaxFileSize" },
            { size: maxFileMb },
          )}
          value={files}
          onChange={(next) => onChange(next)}
          browseLabel={
            uploadSettings.button_label != null
              ? String(uploadSettings.button_label)
              : intl.formatMessage({
                  id: "settings.requestsBookings.preview.selectImages",
                })
          }
          dropLabel={intl.formatMessage({
            id: "settings.requestsBookings.preview.uploadHint",
          })}
          maxFilesReachedMessage={intl.formatMessage({
            id: "settings.requestsBookings.preview.uploadMaxFilesReached",
          })}
          contentDir={intl.locale === "ar" ? "rtl" : "ltr"}
          hideFileCount
          className="w-full"
        />
      );
    }

    case FormQuestionType.ProductsServices:
      return (
        <PublicProductsField
          question={question}
          value={
            Array.isArray(value) ? (value as PublicProductSelection[]) : []
          }
          onChange={onChange as PublicProductsFieldProps["onChange"]}
        />
      );

    case FormQuestionType.JobBooking:
    case FormQuestionType.AssessmentBooking:
      return (
        <PublicBookingField
          question={question}
          value={(value as PublicBookingValue | null) ?? null}
          onChange={onChange as PublicBookingFieldProps["onChange"]}
        />
      );

    default:
      return (
        <SyncfusionInput
          fullWidth
          error={error != null}
          value={String(value ?? "")}
          placeholder={ph("settings.requestsBookings.preview.textPlaceholder")}
          change={(e: { value?: string }) => onChange(String(e.value ?? ""))}
        />
      );
  }
}

function ControlledPhoneField({
  value,
  onChange,
  error,
}: {
  value: PublicPhoneValue;
  onChange: (value: PublicAnswer) => void;
  error?: string | null;
}) {
  const intl = useIntl();
  const { data: countriesList } = useCountries();
  const countryOptions = useMemo(
    () => mapCountriesToPhoneOptions(countriesList ?? []),
    [countriesList],
  );

  return (
    <div className="flex flex-col gap-3">
      <PhoneInput
        fullWidth
        label={intl.formatMessage({
          id: "settings.requestsBookings.palette.phoneNumber",
        })}
        error={error != null}
        countryCode={value.countryCode}
        onCountryCodeChange={(code) => onChange({ ...value, countryCode: code })}
        phoneNumber={value.number}
        onPhoneNumberChange={(number) => onChange({ ...value, number })}
        countryOptions={countryOptions}
        numberPlaceholder={intl.formatMessage({
          id: "settings.requestsBookings.preview.phonePlaceholder",
        })}
      />
      <p className="text-xs leading-relaxed text-[#4A5568] sm:text-[13px]">
        {intl.formatMessage({
          id: "settings.requestsBookings.phoneSmsTransactionalDisclosure",
        })}
      </p>
      <SyncfusionCheckbox
        checked={value.smsConsent}
        change={(checked) => onChange({ ...value, smsConsent: checked })}
        label={intl.formatMessage({
          id: "settings.requestsBookings.phoneSmsMarketingConsent",
        })}
      />
    </div>
  );
}

const ADDRESS_FIELD_LABELS: Record<string, { labelKey: string; placeholderKey: string }> = {
  short_address: {
    labelKey: "settings.requestsBookings.preview.shortAddressLabel",
    placeholderKey: "settings.requestsBookings.preview.shortAddressPlaceholder",
  },
  street: {
    labelKey: "settings.requestsBookings.preview.streetLabel",
    placeholderKey: "settings.requestsBookings.preview.streetPlaceholder",
  },
  unit: {
    labelKey: "settings.requestsBookings.preview.addressUnitOptional",
    placeholderKey: "settings.requestsBookings.preview.addressUnitPlaceholder",
  },
  city: {
    labelKey: "settings.requestsBookings.preview.cityLabel",
    placeholderKey: "settings.requestsBookings.preview.cityPlaceholder",
  },
  province: {
    labelKey: "settings.requestsBookings.preview.provinceLabel",
    placeholderKey: "settings.requestsBookings.preview.provincePlaceholder",
  },
  postal_code: {
    labelKey: "settings.requestsBookings.preview.postalCodeLabel",
    placeholderKey: "settings.requestsBookings.preview.postalPlaceholder",
  },
};

function ControlledAddressField({
  question,
  value,
  onChange,
  error = false,
}: {
  question: HydratedBuilderQuestion;
  value: PublicAddressValue;
  onChange: (value: PublicAddressValue) => void;
  error?: boolean;
}) {
  const intl = useIntl();
  const entries = resolveAddressFieldEntries(question.settings);
  const fieldKeys = entries.map((entry) => entry.key);

  const blockKeys = fieldKeys.filter(
    (k) => k !== "city" && k !== "province" && k !== "postal_code",
  );
  const cityKey = fieldKeys.includes("city");
  const provinceKey = fieldKeys.includes("province");
  const postalKey = fieldKeys.includes("postal_code");

  const renderField = (key: AddressFieldKeyValue) => {
    const entry = entries.find((item) => item.key === key);
    const cfg = ADDRESS_FIELD_LABELS[key] ?? {
      labelKey: "settings.requestsBookings.preview.shortAddressLabel",
      placeholderKey: "settings.requestsBookings.preview.shortAddressPlaceholder",
    };
    // Unit is optional; other address parts are required when the question is.
    const isRequiredPart = key !== AddressFieldKey.Unit;
    const fieldEmpty = String(value[key] ?? "").trim() === "";
    const showFieldError = error && isRequiredPart && fieldEmpty;
    return (
      <SyncfusionInput
        key={key}
        fullWidth
        error={showFieldError}
        label={entry?.label || intl.formatMessage({ id: cfg.labelKey })}
        placeholder={intl.formatMessage({ id: cfg.placeholderKey })}
        value={String(value[key] ?? "")}
        change={(e: { value?: string }) =>
          onChange({ ...value, [key]: String(e.value ?? "") })
        }
      />
    );
  };

  return (
    <div className="flex flex-col gap-3">
      {blockKeys.map(renderField)}
      {cityKey || provinceKey ? (
        <div
          className={`grid grid-cols-1 gap-3 ${
            cityKey && provinceKey ? "@sm:grid-cols-2" : ""
          }`}
        >
          {cityKey ? renderField("city") : null}
          {provinceKey ? renderField("province") : null}
        </div>
      ) : null}
      {postalKey ? renderField("postal_code") : null}
    </div>
  );
}
