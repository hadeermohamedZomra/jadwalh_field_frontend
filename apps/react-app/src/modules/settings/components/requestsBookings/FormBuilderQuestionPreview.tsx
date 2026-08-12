import type { ReactNode } from "react";
import { useState } from "react";
import { useIntl } from "react-intl";
import {
  SyncfusionCheckbox,
  SyncfusionDatePicker,
  SyncfusionFieldRadio,
  SyncfusionInput,
} from "@jadwalh-field/ui";
import type { FormQuestionCategory } from "./form-builder-catalog";
import {
  FormQuestionType,
  normalizeFormQuestionType,
  resolveFormQuestionCategory,
  isFixedLabelStandardizedType,
} from "./form-question-type-enum";
import {
  AreaDimensionFields,
  FormBuilderAddressPreviewFields,
} from "./FormBuilderQuestionChrome";
import type { FormQuestionOption } from "./form-builder-question-options";
import {
  createDefaultQuestionOptions,
  isCheckboxInlineLayout,
} from "./form-builder-question-options";
import {
  ChoiceOptionsEditor,
  CollapsedSelectField,
  LiveDropdownMultiField,
  LiveDropdownSingleField,
} from "./FormBuilderDropdownFields";
import { FormBuilderLeadSourceQuestionEditor } from "./FormBuilderLeadSourceQuestionEditor";
import { FormBuilderStandardizedPhonePreview } from "./FormBuilderStandardizedPhonePreview";
import { FormBuilderImageUploadField } from "./FormBuilderImageUploadField";
import { FormBuilderYesNoField } from "./FormBuilderYesNoField";
import {
  FormBuilderActionQuestionEditor,
} from "./FormBuilderActionQuestionEditor";
import type { FormBuilderBookableUser } from "./form-builder-action-question-shared";
import type { ProductServiceItem } from "@/modules/requests/components/types";

export interface FormBuilderQuestionPreviewProps {
  questionTitle: string;
  category: FormQuestionCategory;
  type: string;
  displayMode?: "idle" | "focusIn" | "focusOut" | "live";
  showEmailMarketingConsent?: boolean;
  showPhoneSmsConsent?: boolean;
  embed?: boolean;
  hideQuestionTitle?: boolean;
  required?: boolean;
  options?: FormQuestionOption[];
  settings?: unknown;
  products?: ProductServiceItem[];
  bookableUsers?: FormBuilderBookableUser[];
  checkboxStackedOptions?: boolean;
  onOptionLabelChange?: (optionId: string, label: string) => void;
  onRemoveOption?: (optionId: string) => void;
  onAddOption?: () => void;
  onLeadSourceOptionsChange?: (options: FormQuestionOption[]) => void;
  onProductsChange?: (products: ProductServiceItem[]) => void;
  onBookableUsersChange?: (users: FormBuilderBookableUser[]) => void;
  onSettingsChange?: (settings: unknown) => void;
  textValue?: string;
  onTextValueChange?: (value: string) => void;
  fieldLabel?: string;
  disabled?: boolean;
  placeholder?: string;
  /** Rendered on the same row as fixed field labels (email/phone) in focus-in. */
  labelEndAdornment?: ReactNode;
}

export function FormBuilderQuestionPreview({
  questionTitle,
  category,
  type,
  displayMode = "idle",
  showEmailMarketingConsent = false,
  showPhoneSmsConsent = false,
  embed = false,
  hideQuestionTitle = false,
  required = false,
  options = [],
  settings,
  products = [],
  bookableUsers = [],
  checkboxStackedOptions,
  onOptionLabelChange,
  onRemoveOption,
  onAddOption,
  onLeadSourceOptionsChange,
  onProductsChange,
  onBookableUsersChange,
  onSettingsChange,
  textValue,
  onTextValueChange,
  fieldLabel,
  disabled: disabledProp,
  placeholder,
  labelEndAdornment,
}: FormBuilderQuestionPreviewProps) {
  const intl = useIntl();
  const questionType = normalizeFormQuestionType(type);
  const questionCategory =
    category === "custom" ||
    category === "standardized" ||
    category === "action"
      ? category
      : resolveFormQuestionCategory(questionType);
  const [emailMarketingConsent, setEmailMarketingConsent] = useState(false);
  const [phoneMarketingSmsConsent, setPhoneMarketingSmsConsent] = useState(false);
  const fieldKey = `${questionCategory}:${questionType}`;
  const isLive = displayMode === "live";
  const isFocusIn = displayMode === "focusIn";
  const isCollapsedDropdown =
    (displayMode === "focusOut" || displayMode === "idle") &&
    (questionType === FormQuestionType.DropdownSingle ||
      questionType === FormQuestionType.DropdownMultiple);

  const subdued = displayMode === "focusOut";
  const previewFieldClass = isLive
    ? ""
    : subdued || isCollapsedDropdown
      ? "pointer-events-none select-none"
      : isFocusIn
        ? ""
        : "pointer-events-none select-none opacity-90";

  const skipAreaBody =
    questionCategory === "custom" &&
    questionType === FormQuestionType.Area &&
    isFocusIn &&
    hideQuestionTitle;

  const resolvedOptions =
    options.length > 0 ? options : createDefaultQuestionOptions(intl, questionType);

  const checkboxOptionCount =
    questionType === FormQuestionType.Checkbox ? options.length : resolvedOptions.length;

  const checkboxInline = isCheckboxInlineLayout(
    questionType,
    checkboxStackedOptions,
    checkboxOptionCount,
  );

  const usesFixedFieldLabel =
    questionCategory === "standardized" &&
    isFixedLabelStandardizedType(questionType);

  const titleNode =
    questionTitle &&
    !hideQuestionTitle &&
    !fieldLabel &&
    !isFocusIn &&
    !checkboxInline &&
    !usesFixedFieldLabel ? (
      <p
        className={`text-sm font-medium mb-2 ${
          isLive ? "text-[#1E3A5F]" : "text-[#374151]"
        }`}
      >
        {questionTitle}
        {required && isLive ? (
          <span className="text-red-500 ms-0.5" aria-hidden>
            *
          </span>
        ) : null}
      </p>
    ) : null;

  const controls = (
    <>
      {titleNode}
      {!skipAreaBody ? (
        <div className={previewFieldClass}>
          {renderControl({
            required,
            fieldKey,
            type: questionType,
            intl,
            isLive,
            isFocusIn,
            displayMode,
            options:
              questionType === FormQuestionType.LeadSource
                ? options
                : resolvedOptions,
            settings,
            products,
            bookableUsers,
            checkboxInline,
            questionTitle,
            onOptionLabelChange,
            onRemoveOption,
            onAddOption,
            onLeadSourceOptionsChange,
            onProductsChange,
            onBookableUsersChange,
            onSettingsChange,
            textValue,
            onTextValueChange,
            fieldLabel,
            disabled: disabledProp,
            placeholder,
            labelEndAdornment,
          })}
        </div>
      ) : null}
      {showEmailMarketingConsent ? (
        <div className={`mt-3 ${isLive ? "" : "pointer-events-none"}`}>
          <SyncfusionCheckbox
            disabled={!isLive}
            checked={emailMarketingConsent}
            change={
              isLive ? () => setEmailMarketingConsent((v) => !v) : undefined
            }
            label={intl.formatMessage({ id: "settings.requestsBookings.emailMarketingConsent" })}
          />
        </div>
      ) : null}
      {showPhoneSmsConsent ? (
        <div className={`mt-3 space-y-3 ${isLive ? "" : "pointer-events-none select-none"}`}>
          <p className="text-xs leading-relaxed text-[#4A5568] sm:text-[13px]">
            {intl.formatMessage({
              id: "settings.requestsBookings.phoneSmsTransactionalDisclosure",
            })}
          </p>
          <SyncfusionCheckbox
            disabled={!isLive}
            checked={phoneMarketingSmsConsent}
            change={
              isLive
                ? () => setPhoneMarketingSmsConsent((v) => !v)
                : undefined
            }
            label={intl.formatMessage({
              id: "settings.requestsBookings.phoneSmsMarketingConsent",
            })}
          />
        </div>
      ) : null}
    </>
  );

  if (embed) {
    return <div>{controls}</div>;
  }

  if (isLive) {
    return (
      <div className="w-full min-w-0 max-w-full [&_.e-input-group]:!max-w-full [&_.e-control-wrapper]:!max-w-full [&_.syncfusion-field-radio-wrapper]:max-w-full">
        {controls}
      </div>
    );
  }

  return (
    <div className="p-3 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB]">
      {controls}
    </div>
  );
}

function renderControl({
  fieldKey,
  type,
  required,
  intl,
  isLive,
  isFocusIn,
  displayMode,
  options,
  settings,
  products,
  bookableUsers,
  checkboxInline,
  questionTitle,
  onOptionLabelChange,
  onRemoveOption,
  onAddOption,
  onLeadSourceOptionsChange,
  onProductsChange,
  onBookableUsersChange,
  onSettingsChange,
  textValue,
  onTextValueChange,
  fieldLabel,
  disabled: disabledProp,
  placeholder,
  labelEndAdornment,
}: {
  fieldKey: string;
  type: string;
  intl: ReturnType<typeof useIntl>;
  isLive: boolean;
  isFocusIn: boolean;
  required: boolean;
  displayMode: string;
  options: FormQuestionOption[];
  settings?: unknown;
  products?: ProductServiceItem[];
  bookableUsers?: FormBuilderBookableUser[];
  checkboxInline: boolean;
  questionTitle: string;
  onOptionLabelChange?: (optionId: string, label: string) => void;
  onRemoveOption?: (optionId: string) => void;
  onAddOption?: () => void;
  onLeadSourceOptionsChange?: (options: FormQuestionOption[]) => void;
  onProductsChange?: (products: ProductServiceItem[]) => void;
  onBookableUsersChange?: (users: FormBuilderBookableUser[]) => void;
  onSettingsChange?: (settings: unknown) => void;
  textValue?: string;
  onTextValueChange?: (value: string) => void;
  fieldLabel?: string;
  disabled?: boolean;
  placeholder?: string;
  labelEndAdornment?: ReactNode;
}): ReactNode {
  const ph = (id: string) => intl.formatMessage({ id });
  const normalizedType = normalizeFormQuestionType(type);
  const resolvedCategory = resolveFormQuestionCategory(normalizedType);
  const inputDisabled = disabledProp ?? !isLive;
  const isRtl = intl.locale === "ar";
  const chooseOptions = ph("settings.requestsBookings.preview.chooseOptions");
  const selectPlaceholder = ph("settings.requestsBookings.preview.selectPlaceholder");

  if (resolvedCategory === "action") {
    return (
      <ActionPreview
        type={normalizedType}
        displayMode={displayMode}
        required={required}
        settings={settings}
        products={products}
        bookableUsers={bookableUsers}
        onProductsChange={onProductsChange}
        onBookableUsersChange={onBookableUsersChange}
        onSettingsChange={onSettingsChange}
      />
    );
  }

  if (resolvedCategory === "standardized") {
    return (
      <StandardizedPreview
        type={normalizedType}
        intl={intl}
        inputDisabled={inputDisabled}
        isFocusIn={isFocusIn}
        options={options}
        settings={settings}
        onLeadSourceOptionsChange={onLeadSourceOptionsChange}
        required={required}
        isLive={isLive}
        displayMode={displayMode}
        questionTitle={questionTitle}
        labelEndAdornment={labelEndAdornment}
      />
    );
  }

  switch (normalizedType) {
    case FormQuestionType.DropdownSingle:
      if (isFocusIn && onOptionLabelChange && onRemoveOption && onAddOption) {
        return (
          <ChoiceOptionsEditor
            options={options}
            variant="numbered"
            editable
            onOptionLabelChange={onOptionLabelChange}
            onRemoveOption={onRemoveOption}
            onAddOption={onAddOption}
          />
        );
      }
      if (isLive) {
        return (
          <LiveDropdownSingleField options={options} placeholder={selectPlaceholder} />
        );
      }
      return (
        <CollapsedSelectField placeholder={chooseOptions} />
      );

    case FormQuestionType.DropdownMultiple:
      if (isFocusIn && onOptionLabelChange && onRemoveOption && onAddOption) {
        return (
          <ChoiceOptionsEditor
            options={options}
            variant="checkbox"
            editable
            onOptionLabelChange={onOptionLabelChange}
            onRemoveOption={onRemoveOption}
            onAddOption={onAddOption}
          />
        );
      }
      if (isLive) {
        return (
          <LiveDropdownMultiField options={options} placeholder={chooseOptions} />
        );
      }
      return (
        <CollapsedSelectField placeholder={chooseOptions} />
      );

    case FormQuestionType.Checkbox:
      if (isFocusIn && onAddOption) {
        if (checkboxInline) {
          return (
            <button
              type="button"
              onClick={onAddOption}
              className="w-fit rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB] cursor-pointer"
            >
              {intl.formatMessage({ id: "settings.requestsBookings.addOption" })}
            </button>
          );
        }
        if (onOptionLabelChange && onRemoveOption) {
          return (
            <ChoiceOptionsEditor
              options={options}
              variant="checkbox"
              editable
              allowRemoveAnyOption
              onOptionLabelChange={onOptionLabelChange}
              onRemoveOption={onRemoveOption}
              onAddOption={onAddOption}
            />
          );
        }
      }
      if (checkboxInline) {
        const inlineLabel =
          (required && isLive) ? `${questionTitle} *` : (questionTitle || "");
        return (
          <SyncfusionCheckbox
            disabled={disabledProp === true}
            checked={false}
            label={inlineLabel}
            enableRtl={isRtl}
            labelPosition="After"
          />
        );
      }
      return (
        <div className="flex flex-col gap-2">
          {options.map((opt) => (
            <SyncfusionCheckbox
              key={opt.id}
              disabled={disabledProp === true}
              checked={false}
              label={opt.label}
            />
          ))}
        </div>
      );

    case FormQuestionType.Radio:
      if (isFocusIn && onOptionLabelChange && onRemoveOption && onAddOption) {
        return (
          <ChoiceOptionsEditor
            options={options}
            variant="radio"
            editable
            onOptionLabelChange={onOptionLabelChange}
            onRemoveOption={onRemoveOption}
            onAddOption={onAddOption}
          />
        );
      }
      return (
        <div className="flex flex-col gap-2">
          {options.map((opt, index) => (
            <SyncfusionFieldRadio
              key={opt.id}
              disabled={inputDisabled}
              checked={index === 0 && displayMode !== "live"}
              name={`preview-radio-${fieldKey}`}
              value={opt.id}
              label={opt.label}
              enableRtl={isRtl}
              labelPosition="After"
            />
          ))}
        </div>
      );

    case FormQuestionType.ShortAnswer:
      return (
        <SyncfusionInput
          fullWidth
          disabled={inputDisabled}
          label={fieldLabel}
          value={textValue}
          change={(e: { value?: string }) =>
            onTextValueChange?.(String(e.value ?? ""))
          }
          placeholder={
            placeholder ??
            (fieldLabel
              ? undefined
              : ph("settings.requestsBookings.preview.textPlaceholder"))
          }
        />
      );
    case FormQuestionType.LongAnswer: {
      const textareaPlaceholder = fieldLabel
        ? undefined
        : ph("settings.requestsBookings.preview.textareaPlaceholder");

      // Builder modes: native textarea keeps placeholder top-aligned. Syncfusion
      // multiline inherits a 220px min-height and can look like a tall single-line
      // input with the placeholder vertically centered ("down") after drag remounts.
      if (!isLive) {
        return (
          <textarea
            disabled
            readOnly
            rows={4}
            tabIndex={-1}
            placeholder={textareaPlaceholder}
            value={textValue ?? ""}
            className="form-builder-long-answer-preview w-full min-h-[96px] resize-none rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] px-3 pt-3 pb-3 text-sm leading-[22px] text-[#111827] placeholder:text-[#9CA3AF] placeholder:leading-[22px] cursor-default"
          />
        );
      }

      return (
        <div className="[&_.e-input-group]:!h-auto [&_textarea]:!min-h-[120px] [&_textarea]:!h-auto [&_textarea]:resize-y">
          <SyncfusionInput
            fullWidth
            disabled={inputDisabled}
            multiline
            rows={5}
            label={fieldLabel}
            value={textValue}
            change={(e: { value?: string }) =>
              onTextValueChange?.(String(e.value ?? ""))
            }
            placeholder={textareaPlaceholder}
          />
        </div>
      );
    }
    case FormQuestionType.Numerical:
      return (
        <SyncfusionInput
          fullWidth
          disabled={inputDisabled}
          type="number"
          placeholder={ph("settings.requestsBookings.preview.numberPlaceholder")}
        />
      );
    case FormQuestionType.UploadImages:
      {
        const uploadSettings =
          settings && typeof settings === "object"
            ? (settings as Record<string, unknown>)
            : {};
        return (
          <FormBuilderImageUploadField
            interactive={isLive}
            buttonLabel={
              uploadSettings.button_label != null
                ? String(uploadSettings.button_label)
                : undefined
            }
            maxFileMb={
              uploadSettings.max_file_mb != null
                ? Number(uploadSettings.max_file_mb) || 50
                : 50
            }
          />
        );
      }
    case FormQuestionType.YesNo:
      return (
        <FormBuilderYesNoField
          disabled={inputDisabled}
          previewOnly={isLive}
        />
      );
    case FormQuestionType.Date:
      return (
        <SyncfusionDatePicker
          disabled={inputDisabled}
          placeholder={ph("settings.requestsBookings.preview.datePlaceholder")}
          className="w-full"
        />
      );
    case FormQuestionType.Area:
      return (
        <div className="grid grid-cols-1 gap-3 @sm:grid-cols-3">
          <AreaDimensionFields inputDisabled={inputDisabled} />
        </div>
      );
    default:
      return (
        <SyncfusionInput
          fullWidth
          disabled={inputDisabled}
          placeholder={ph("settings.requestsBookings.preview.textPlaceholder")}
        />
      );
  }
}

function standardizedFieldLabel(
  labelText: string,
  required: boolean,
  showRequiredIndicator: boolean,
) {
  if (!showRequiredIndicator || !required) return labelText;
  return (
    <>
      {labelText}
      <span className="text-red-500 ms-0.5" aria-hidden>
        *
      </span>
    </>
  );
}

function StandardizedPreview({
  type,
  intl,
  inputDisabled,
  isFocusIn,
  isLive,
  displayMode,
  required,
  options,
  settings,
  onLeadSourceOptionsChange,
  questionTitle,
  labelEndAdornment,
}: {
  type: string;
  intl: ReturnType<typeof useIntl>;
  inputDisabled: boolean;
  isFocusIn: boolean;
  isLive: boolean;
  displayMode: string;
  required: boolean;
  options: FormQuestionOption[];
  settings?: unknown;
  onLeadSourceOptionsChange?: (options: FormQuestionOption[]) => void;
  questionTitle?: string;
  labelEndAdornment?: ReactNode;
}) {
  const ph = (id: string) => intl.formatMessage({ id });
  const isBuilderCollapsed =
    !isLive && !isFocusIn && displayMode !== "live";

  switch (type) {
    case FormQuestionType.FirstName:
    case FormQuestionType.LastName:
      return (
        <SyncfusionInput
          fullWidth
          disabled={inputDisabled}
          placeholder={ph("settings.requestsBookings.preview.textPlaceholder")}
        />
      );
    case FormQuestionType.Address:
      return (
        <FormBuilderAddressPreviewFields
          inputDisabled={inputDisabled}
          settings={settings}
        />
      );
    case FormQuestionType.CompanyName:
      return (
        <SyncfusionInput
          fullWidth
          disabled={inputDisabled}
          placeholder={ph("settings.requestsBookings.preview.companyPlaceholder")}
        />
      );
    case FormQuestionType.Email:
      return (
        <SyncfusionInput
          fullWidth
          disabled={inputDisabled}
          type="email"
          label={standardizedFieldLabel(
            questionTitle ?? "",
            required,
            isLive,
          )}
          labelEndAdornment={labelEndAdornment}
          placeholder={ph("settings.requestsBookings.preview.emailPlaceholder")}
        />
      );
    case FormQuestionType.Phone:
      return (
        <FormBuilderStandardizedPhonePreview
          disabled={inputDisabled}
          required={required}
          showRequiredIndicator={isLive}
          label={questionTitle}
          labelEndAdornment={labelEndAdornment}
        />
      );
    case FormQuestionType.LeadSource: {
      const leadSourcePreviewOptions =
        options.length > 0
          ? options
          : createDefaultQuestionOptions(intl, FormQuestionType.LeadSource);
      if (isFocusIn && onLeadSourceOptionsChange) {
        return (
          <FormBuilderLeadSourceQuestionEditor
            options={options}
            onOptionsChange={onLeadSourceOptionsChange}
          />
        );
      }
      if (isBuilderCollapsed) {
        return (
          <CollapsedSelectField placeholder={ph("settings.requestsBookings.preview.selectPlaceholder")} />
        );
      }
      return (
        <LiveDropdownSingleField
          options={leadSourcePreviewOptions}
          placeholder={ph("settings.requestsBookings.preview.selectPlaceholder")}
        />
      );
    }
    default:
      return (
        <SyncfusionInput
          fullWidth
          disabled={inputDisabled}
          placeholder={ph("settings.requestsBookings.preview.textPlaceholder")}
        />
      );
  }
}

function ActionPreview({
  type,
  displayMode,
  required,
  settings,
  products,
  bookableUsers,
  onProductsChange,
  onBookableUsersChange,
  onSettingsChange,
}: {
  type: string;
  displayMode: "idle" | "focusIn" | "focusOut" | "live";
  required: boolean;
  settings?: unknown;
  products?: ProductServiceItem[];
  bookableUsers?: FormBuilderBookableUser[];
  onProductsChange?: (products: ProductServiceItem[]) => void;
  onBookableUsersChange?: (users: FormBuilderBookableUser[]) => void;
  onSettingsChange?: (settings: unknown) => void;
}) {
  switch (type) {
    case FormQuestionType.ProductsServices:
      return (
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-4">
          <FormBuilderActionQuestionEditor
            type={type}
            settings={settings}
            products={products}
            bookableUsers={bookableUsers}
            displayMode={displayMode}
            required={required}
            onProductsChange={onProductsChange}
            onBookableUsersChange={onBookableUsersChange}
            onSettingsChange={onSettingsChange}
          />
        </div>
      );
    case FormQuestionType.JobBooking:
    case FormQuestionType.AssessmentBooking:
      return (
        <div>
          <FormBuilderActionQuestionEditor
            type={type}
            settings={settings}
            products={products}
            bookableUsers={bookableUsers}
            displayMode={displayMode}
            required={required}
            onProductsChange={onProductsChange}
            onBookableUsersChange={onBookableUsersChange}
            onSettingsChange={onSettingsChange}
          />
        </div>
      );
    default:
      return null;
  }
}
