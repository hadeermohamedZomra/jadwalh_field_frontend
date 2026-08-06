import { FormQuestionType, normalizeFormQuestionType } from "./form-question-type-enum";
import { defaultAddressQuestionSettings } from "./form-builder-address-settings";

export function defaultQuestionSettingsForType(type: string): unknown {
  const normalized = normalizeFormQuestionType(type);
  switch (normalized) {
    case FormQuestionType.Email:
      return {
        receive_marketing_emails_is_enabled: false,
        receive_marketing_emails_is_required: false,
      };
    case FormQuestionType.Phone:
      return {
        receive_marketing_sms_is_enabled: false,
        receive_marketing_sms_is_required: false,
      };
    case FormQuestionType.Address:
      return defaultAddressQuestionSettings();
    case FormQuestionType.Area:
      return { fields: ["width", "length", "unit"] };
    case FormQuestionType.UploadImages:
      return {
        max_files: null,
        max_file_mb: 50,
        button_label: "Select Images",
      };
    case FormQuestionType.ProductsServices:
      return {
        show_prices: true,
        show_free: true,
      };
    case FormQuestionType.AssessmentBooking:
      return {
        duration_minutes: 60,
        price: 0,
        show_free: false,
      };
    default:
      return [];
  }
}

/** Payload `settings` for PUT /structure — preserve objects/arrays from state. */
export function serializeQuestionSettingsForPayload(
  settings: unknown,
  type: string,
): unknown {
  if (settings == null) {
    return defaultQuestionSettingsForType(type);
  }
  if (Array.isArray(settings)) {
    return settings.length === 0 ? [] : settings;
  }
  if (typeof settings === "object") {
    return settings;
  }
  return defaultQuestionSettingsForType(type);
}
