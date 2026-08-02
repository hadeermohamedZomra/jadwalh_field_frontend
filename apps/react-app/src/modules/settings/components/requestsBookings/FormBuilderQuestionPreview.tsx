import type { ReactNode } from "react";
import { useIntl } from "react-intl";
import {
  SyncfusionCheckbox,
  SyncfusionDatePicker,
  SyncfusionFieldRadio,
  SyncfusionInput,
  SyncfusionSwitch,
} from "@jadwalh-field/ui";
import type { FormQuestionCategory } from "./form-builder-catalog";
import {
  FormQuestionType,
  normalizeFormQuestionType,
  resolveFormQuestionCategory,
} from "./form-question-type-enum";
import { AreaDimensionFields } from "./FormBuilderQuestionChrome";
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

export interface FormBuilderQuestionPreviewProps {
  questionTitle: string;
  category: FormQuestionCategory;
  type: string;
  displayMode?: "idle" | "focusIn" | "focusOut" | "live";
  showEmailMarketingConsent?: boolean;
  embed?: boolean;
  hideQuestionTitle?: boolean;
  required?: boolean;
  options?: FormQuestionOption[];
  checkboxStackedOptions?: boolean;
  onOptionLabelChange?: (optionId: string, label: string) => void;
  onRemoveOption?: (optionId: string) => void;
  onAddOption?: () => void;
  onLeadSourceOptionsChange?: (options: FormQuestionOption[]) => void;
  textValue?: string;
  onTextValueChange?: (value: string) => void;
  fieldLabel?: string;
  disabled?: boolean;
  placeholder?: string;
}

export function FormBuilderQuestionPreview({
  questionTitle,
  category,
  type,
  displayMode = "idle",
  showEmailMarketingConsent = false,
  embed = false,
  hideQuestionTitle = false,
  required = false,
  options = [],
  checkboxStackedOptions,
  onOptionLabelChange,
  onRemoveOption,
  onAddOption,
  onLeadSourceOptionsChange,
  textValue,
  onTextValueChange,
  fieldLabel,
  disabled: disabledProp,
  placeholder,
}: FormBuilderQuestionPreviewProps) {
  const intl = useIntl();
  const questionType = normalizeFormQuestionType(type);
  const questionCategory =
    category === "custom" ||
    category === "standardized" ||
    category === "action"
      ? category
      : resolveFormQuestionCategory(questionType);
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

  const titleNode =
    !hideQuestionTitle &&
    !fieldLabel &&
    !isFocusIn &&
    !checkboxInline ? (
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
            category: questionCategory,
            type: questionType,
            intl,
            isLive,
            isFocusIn,
            displayMode,
            options:
              questionType === FormQuestionType.LeadSource
                ? options
                : resolvedOptions,
            checkboxInline,
            questionTitle,
            onOptionLabelChange,
            onRemoveOption,
            onAddOption,
            onLeadSourceOptionsChange,
            textValue,
            onTextValueChange,
            fieldLabel,
            disabled: disabledProp,
            placeholder,
          })}
        </div>
      ) : null}
      {showEmailMarketingConsent && isFocusIn ? (
        <div className="mt-3">
          <SyncfusionCheckbox
            disabled
            checked={false}
            label={intl.formatMessage({ id: "settings.requestsBookings.emailMarketingConsent" })}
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
  category,
  type,
  required,
  intl,
  isLive,
  isFocusIn,
  displayMode,
  options,
  checkboxInline,
  questionTitle,
  onOptionLabelChange,
  onRemoveOption,
  onAddOption,
  onLeadSourceOptionsChange,
  textValue,
  onTextValueChange,
  fieldLabel,
  disabled: disabledProp,
  placeholder,
}: {
  fieldKey: string;
  category: FormQuestionCategory;
  type: string;
  intl: ReturnType<typeof useIntl>;
  isLive: boolean;
  isFocusIn: boolean;
  required: boolean;
  displayMode: string;
  options: FormQuestionOption[];
  checkboxInline: boolean;
  questionTitle: string;
  onOptionLabelChange?: (optionId: string, label: string) => void;
  onRemoveOption?: (optionId: string) => void;
  onAddOption?: () => void;
  onLeadSourceOptionsChange?: (options: FormQuestionOption[]) => void;
  textValue?: string;
  onTextValueChange?: (value: string) => void;
  fieldLabel?: string;
  disabled?: boolean;
  placeholder?: string;
}): ReactNode {
  const ph = (id: string) => intl.formatMessage({ id });
  const inputDisabled = disabledProp ?? !isLive;
  const isRtl = intl.locale === "ar";
  const chooseOptions = ph("settings.requestsBookings.preview.chooseOptions");
  const selectPlaceholder = ph("settings.requestsBookings.preview.selectPlaceholder");

  if (category === "action") {
    return <ActionPreview type={type} intl={intl} inputDisabled={inputDisabled} />;
  }

  if (category === "standardized") {
    return (
      <StandardizedPreview
        type={type}
        intl={intl}
        inputDisabled={inputDisabled}
        isFocusIn={isFocusIn}
        options={options}
        onLeadSourceOptionsChange={onLeadSourceOptionsChange}
      />
    );
  }

  switch (type) {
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
            disabled={inputDisabled}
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
              disabled={inputDisabled}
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
    case FormQuestionType.LongAnswer:
      return (
        <div
          className={
            isLive
              ? "[&_.e-input-group]:!h-auto [&_textarea]:!min-h-[120px] [&_textarea]:resize-y"
              : undefined
          }
        >
          <SyncfusionInput
            fullWidth
            disabled={inputDisabled}
            multiline
            rows={isLive ? 5 : 4}
            label={fieldLabel}
            value={textValue}
            change={(e: { value?: string }) =>
              onTextValueChange?.(String(e.value ?? ""))
            }
            placeholder={
              fieldLabel
                ? undefined
                : ph("settings.requestsBookings.preview.textareaPlaceholder")
            }
          />
        </div>
      );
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
      return <FormBuilderImageUploadField interactive={isLive} />;
    case FormQuestionType.YesNo:
      return (
        <div className="flex items-center gap-3">
          <span className="text-sm text-[#6B7280]">
            {intl.formatMessage({ id: "settings.requestsBookings.preview.no" })}
          </span>
          <SyncfusionSwitch
            checked={false}
            disabled={inputDisabled}
            change={() => undefined}
          />
          <span className="text-sm text-[#6B7280]">
            {intl.formatMessage({ id: "settings.requestsBookings.preview.yes" })}
          </span>
        </div>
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
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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

function StandardizedPreview({
  type,
  intl,
  inputDisabled,
  isFocusIn,
  options,
  onLeadSourceOptionsChange,
}: {
  type: string;
  intl: ReturnType<typeof useIntl>;
  inputDisabled: boolean;
  isFocusIn: boolean;
  options: FormQuestionOption[];
  onLeadSourceOptionsChange?: (options: FormQuestionOption[]) => void;
}) {
  const ph = (id: string) => intl.formatMessage({ id });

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
        <div className="flex flex-col gap-3">
          <SyncfusionInput
            fullWidth
            disabled={inputDisabled}
            placeholder={ph("settings.requestsBookings.preview.streetPlaceholder")}
          />
          <SyncfusionInput
            fullWidth
            disabled={inputDisabled}
            placeholder={ph("settings.requestsBookings.preview.cityPlaceholder")}
          />
          <div className="grid grid-cols-2 gap-3">
            <SyncfusionInput
              fullWidth
              disabled={inputDisabled}
              placeholder={ph("settings.requestsBookings.preview.provincePlaceholder")}
            />
            <SyncfusionInput
              fullWidth
              disabled={inputDisabled}
              placeholder={ph("settings.requestsBookings.preview.postalPlaceholder")}
            />
          </div>
        </div>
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
          label={intl.formatMessage({
            id: "settings.requestsBookings.palette.email",
          })}
          placeholder={ph("settings.requestsBookings.preview.emailPlaceholder")}
        />
      );
    case FormQuestionType.Phone:
      return <FormBuilderStandardizedPhonePreview disabled={inputDisabled} />;
    case FormQuestionType.LeadSource:
      if (isFocusIn && onLeadSourceOptionsChange) {
        return (
          <FormBuilderLeadSourceQuestionEditor
            options={options}
            onOptionsChange={onLeadSourceOptionsChange}
          />
        );
      }
      if (options.length > 0) {
        return (
          <LiveDropdownSingleField
            options={options}
            placeholder={ph("settings.requestsBookings.preview.selectPlaceholder")}
          />
        );
      }
      return (
        <CollapsedSelectField placeholder={ph("settings.requestsBookings.preview.selectPlaceholder")} />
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

function ActionPreview({
  type,
  intl,
  inputDisabled,
}: {
  type: string;
  intl: ReturnType<typeof useIntl>;
  inputDisabled: boolean;
}) {
  switch (type) {
    case FormQuestionType.ProductsServices:
      return (
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-4">
          <CollapsedSelectField
            placeholder={intl.formatMessage({
              id: "settings.requestsBookings.preview.selectServicePlaceholder",
            })}
          />
        </div>
      );
    case FormQuestionType.JobBooking:
    case FormQuestionType.AssessmentBooking:
      return (
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 flex flex-col gap-3">
          <CollapsedSelectField
            placeholder={intl.formatMessage({
              id: "settings.requestsBookings.preview.selectServicePlaceholder",
            })}
          />
          <SyncfusionDatePicker
            disabled={inputDisabled}
            placeholder={intl.formatMessage({
              id: "settings.requestsBookings.preview.datePlaceholder",
            })}
            className="w-full"
          />
        </div>
      );
    default:
      return null;
  }
}
