import type { ReactNode } from "react";
import { useIntl } from "react-intl";
import {
  SyncfusionButton,
  SyncfusionCheckbox,
  SyncfusionDatePicker,
  SyncfusionFieldRadio,
  SyncfusionInput,
  SyncfusionSelect,
  SyncfusionSwitch,
} from "@jadwalh-field/ui";
import type { FormQuestionCategory } from "./form-builder-catalog";
import { AreaDimensionFields } from "./FormBuilderQuestionChrome";

export interface FormBuilderQuestionPreviewProps {
  questionTitle: string;
  category: FormQuestionCategory;
  type: string;
  displayMode?: "idle" | "focusIn" | "focusOut";
  showEmailMarketingConsent?: boolean;
  embed?: boolean;
  /** Title is rendered by parent chrome (focus in/out heading). */
  hideQuestionTitle?: boolean;
}

export function FormBuilderQuestionPreview({
  questionTitle,
  category,
  type,
  displayMode = "idle",
  showEmailMarketingConsent = false,
  embed = false,
  hideQuestionTitle = false,
}: FormBuilderQuestionPreviewProps) {
  const intl = useIntl();
  const fieldKey = `${category}:${type}`;
  const subdued = displayMode === "focusOut";
  const previewFieldClass = subdued
    ? "pointer-events-none select-none"
    : displayMode === "focusIn"
      ? ""
      : "pointer-events-none select-none opacity-90";

  const skipAreaBody =
    category === "custom" && type === "area" && displayMode === "focusIn" && hideQuestionTitle;

  const controls = (
    <>
      {!hideQuestionTitle && displayMode !== "focusIn" && (
        <p className="text-sm font-medium text-[#374151] mb-3">{questionTitle}</p>
      )}
      {!skipAreaBody ? (
        <div className={previewFieldClass}>
          {renderControl(fieldKey, category, type, intl, displayMode === "focusIn")}
        </div>
      ) : null}
      {showEmailMarketingConsent && displayMode === "focusIn" ? (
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

  return (
    <div className="p-3 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB]">
      {controls}
    </div>
  );
}

function renderControl(
  fieldKey: string,
  category: FormQuestionCategory,
  type: string,
  intl: ReturnType<typeof useIntl>,
  focusInControls: boolean,
): ReactNode {
  const ph = (id: string) => intl.formatMessage({ id });
  const inputDisabled = !focusInControls;

  if (category === "action") {
    return <ActionPreview type={type} intl={intl} inputDisabled={inputDisabled} />;
  }

  if (category === "standardized") {
    return (
      <StandardizedPreview
        type={type}
        intl={intl}
        inputDisabled={inputDisabled}
        focusInControls={focusInControls}
      />
    );
  }

  switch (type) {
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
        <SyncfusionInput
          fullWidth
          disabled={inputDisabled}
          multiline
          rows={4}
          placeholder={ph("settings.requestsBookings.preview.textareaPlaceholder")}
        />
      );
    case "dropdown_single":
    case "dropdown_multiple":
      return (
        <SyncfusionSelect
          enabled={!inputDisabled}
          placeholder={ph("settings.requestsBookings.preview.selectPlaceholder")}
          dataSource={[
            {
              value: "1",
              text: intl.formatMessage({ id: "settings.requestsBookings.preview.sampleOption" }),
            },
          ]}
          fields={{ text: "text", value: "value" }}
          className="w-full"
        />
      );
    case "checkbox":
      return (
        <div className="flex flex-col gap-2">
          <SyncfusionCheckbox
            disabled={inputDisabled}
            checked={false}
            label={intl.formatMessage({ id: "settings.requestsBookings.preview.sampleOption" })}
          />
          <SyncfusionCheckbox
            disabled={inputDisabled}
            checked={false}
            label={intl.formatMessage({
              id: "settings.requestsBookings.preview.sampleOptionTwo",
            })}
          />
        </div>
      );
    case "radio":
      return (
        <div className="flex flex-col gap-2">
          <SyncfusionFieldRadio
            disabled={inputDisabled}
            checked={true}
            name={`preview-radio-${fieldKey}`}
            value="1"
            label={intl.formatMessage({ id: "settings.requestsBookings.preview.sampleOption" })}
          />
          <SyncfusionFieldRadio
            disabled={inputDisabled}
            checked={false}
            name={`preview-radio-${fieldKey}`}
            value="2"
            label={intl.formatMessage({
              id: "settings.requestsBookings.preview.sampleOptionTwo",
            })}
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
      return (
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#D1D5DB] bg-white px-4 py-8">
          <SyncfusionButton variant="outline" disabled className="rounded-lg">
            {intl.formatMessage({ id: "settings.requestsBookings.preview.selectImages" })}
          </SyncfusionButton>
          <p className="text-xs text-[#9CA3AF] text-center">
            {intl.formatMessage({ id: "settings.requestsBookings.preview.uploadHint" })}
          </p>
        </div>
      );
    case "yes_no":
      return (
        <div className="flex items-center gap-3">
          <span className="text-sm text-[#6B7280]">
            {intl.formatMessage({ id: "settings.requestsBookings.preview.no" })}
          </span>
          <SyncfusionSwitch checked={false} disabled change={() => undefined} />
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
  focusInControls,
}: {
  type: string;
  intl: ReturnType<typeof useIntl>;
  inputDisabled: boolean;
  focusInControls: boolean;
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
          label={focusInControls ? intl.formatMessage({ id: "settings.requestsBookings.palette.email" }) : undefined}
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
        <SyncfusionSelect
          enabled={!inputDisabled}
          placeholder={ph("settings.requestsBookings.preview.selectPlaceholder")}
          dataSource={[
            {
              value: "referral",
              text: intl.formatMessage({ id: "settings.requestsBookings.preview.leadReferral" }),
            },
          ]}
          fields={{ text: "text", value: "value" }}
          className="w-full"
        />
      );
    default:
      return (
        <SyncfusionInput fullWidth disabled={inputDisabled} placeholder={ph("settings.requestsBookings.preview.textPlaceholder")} />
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
          <SyncfusionSelect
            enabled={!inputDisabled}
            placeholder={intl.formatMessage({
              id: "settings.requestsBookings.preview.selectServicePlaceholder",
            })}
            dataSource={[]}
            fields={{ text: "text", value: "value" }}
            className="w-full"
          />
        </div>
      );
    case "add_job_booking":
    case "add_assessment_booking":
      return (
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 flex flex-col gap-3">
          <SyncfusionSelect
            enabled={!inputDisabled}
            placeholder={intl.formatMessage({
              id: "settings.requestsBookings.preview.selectServicePlaceholder",
            })}
            dataSource={[]}
            fields={{ text: "text", value: "value" }}
            className="w-full"
          />
          <SyncfusionDatePicker
            disabled={inputDisabled}
            placeholder={intl.formatMessage({ id: "settings.requestsBookings.preview.datePlaceholder" })}
            className="w-full"
          />
        </div>
      );
    default:
      return null;
  }
}
