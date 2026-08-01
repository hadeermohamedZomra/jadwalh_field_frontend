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
}: FormBuilderQuestionPreviewProps) {
  const intl = useIntl();
  const fieldKey = `${category}:${type}`;
  const isLive = displayMode === "live";
  const isFocusIn = displayMode === "focusIn";
  const isCollapsedDropdown =
    (displayMode === "focusOut" || displayMode === "idle") &&
    (type === "dropdown_single" || type === "dropdown_multiple");

  const subdued = displayMode === "focusOut";
  const previewFieldClass = isLive
    ? ""
    : subdued || isCollapsedDropdown
      ? "pointer-events-none select-none"
      : isFocusIn
        ? ""
        : "pointer-events-none select-none opacity-90";

  const skipAreaBody =
    category === "custom" && type === "area" && isFocusIn && hideQuestionTitle;

  const resolvedOptions =
    options.length > 0 ? options : createDefaultQuestionOptions(intl, type);

  const checkboxOptionCount = type === "checkbox" ? options.length : resolvedOptions.length;

  const checkboxInline = isCheckboxInlineLayout(
    type,
    checkboxStackedOptions,
    checkboxOptionCount,
  );

  const titleNode =
    !hideQuestionTitle && !isFocusIn && !checkboxInline ? (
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
            category,
            type,
            intl,
            isLive,
            isFocusIn,
            displayMode,
            options: resolvedOptions,
            checkboxInline,
            questionTitle,
            onOptionLabelChange,
            onRemoveOption,
            onAddOption,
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
}): ReactNode {
  const ph = (id: string) => intl.formatMessage({ id });
  const inputDisabled = !isLive;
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
      />
    );
  }

  switch (type) {
    case "dropdown_single":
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

    case "dropdown_multiple":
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

    case "checkbox":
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

    case "radio":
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

    case "short_answer":
      return (
        <SyncfusionInput
          fullWidth
          disabled={inputDisabled}
          placeholder={ph("settings.requestsBookings.preview.textPlaceholder")}
        />
      );
    case "long_answer":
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
            placeholder={ph("settings.requestsBookings.preview.textareaPlaceholder")}
          />
        </div>
      );
    case "numerical":
      return (
        <SyncfusionInput
          fullWidth
          disabled={inputDisabled}
          type="number"
          placeholder={ph("settings.requestsBookings.preview.numberPlaceholder")}
        />
      );
    case "image_upload":
      return <FormBuilderImageUploadField interactive={isLive} />;
    case "yes_no":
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
    case "date_picker":
      return (
        <SyncfusionDatePicker
          disabled={inputDisabled}
          placeholder={ph("settings.requestsBookings.preview.datePlaceholder")}
          className="w-full"
        />
      );
    case "area":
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
}: {
  type: string;
  intl: ReturnType<typeof useIntl>;
  inputDisabled: boolean;
  isFocusIn: boolean;
}) {
  const ph = (id: string) => intl.formatMessage({ id });

  switch (type) {
    case "address":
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
    case "company_name":
      return (
        <SyncfusionInput
          fullWidth
          disabled={inputDisabled}
          placeholder={ph("settings.requestsBookings.preview.companyPlaceholder")}
        />
      );
    case "email":
      return (
        <SyncfusionInput
          fullWidth
          disabled={inputDisabled}
          type="email"
          label={
            isFocusIn
              ? intl.formatMessage({ id: "settings.requestsBookings.palette.email" })
              : undefined
          }
          placeholder={ph("settings.requestsBookings.preview.emailPlaceholder")}
        />
      );
    case "phone_number":
      return (
        <SyncfusionInput
          fullWidth
          disabled={inputDisabled}
          type="tel"
          placeholder={ph("settings.requestsBookings.preview.phonePlaceholder")}
        />
      );
    case "lead_source":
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
    case "add_products_services":
      return (
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-4">
          <CollapsedSelectField
            placeholder={intl.formatMessage({
              id: "settings.requestsBookings.preview.selectServicePlaceholder",
            })}
          />
        </div>
      );
    case "add_job_booking":
    case "add_assessment_booking":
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
