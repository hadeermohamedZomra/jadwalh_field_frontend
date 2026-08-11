export type FormQuestionCategory = "standardized" | "custom" | "action";

/** Backend `form_question_type_enum` values (API slug strings). */
export const FormQuestionType = {
  FirstName: "first_name",
  LastName: "last_name",
  CompanyName: "company_name",
  Email: "email",
  Phone: "phone",
  Address: "address",
  LeadSource: "lead_source",
  ShortAnswer: "short_answer",
  LongAnswer: "long_answer",
  DropdownSingle: "dropdown_single",
  DropdownMultiple: "dropdown_multiple",
  Checkbox: "checkbox",
  Radio: "radio",
  Numerical: "numerical",
  UploadImages: "upload_images",
  YesNo: "yes_no",
  Date: "date",
  Area: "area",
  ProductsServices: "products_services",
  JobBooking: "job_booking",
  AssessmentBooking: "assessment_booking",
  /** Post-submit confirmation screen (form layout; not a draggable palette question). */
  ConfirmationMessage: "confirmation_message",
} as const;

export type FormQuestionTypeValue =
  (typeof FormQuestionType)[keyof typeof FormQuestionType];

const STANDARDIZED_TYPES = new Set<string>([
  FormQuestionType.FirstName,
  FormQuestionType.LastName,
  FormQuestionType.CompanyName,
  FormQuestionType.Email,
  FormQuestionType.Phone,
  FormQuestionType.Address,
  FormQuestionType.LeadSource,
]);

const ACTION_TYPES = new Set<string>([
  FormQuestionType.ProductsServices,
  FormQuestionType.JobBooking,
  FormQuestionType.AssessmentBooking,
]);

const LEGACY_TYPE_ALIASES: Record<string, FormQuestionTypeValue> = {
  phone_number: FormQuestionType.Phone,
  image_upload: FormQuestionType.UploadImages,
  date_picker: FormQuestionType.Date,
  add_products_services: FormQuestionType.ProductsServices,
  add_job_booking: FormQuestionType.JobBooking,
  add_assessment_booking: FormQuestionType.AssessmentBooking,
};

/** Normalize stored/API question type to `form_question_type_enum` slug. */
export function normalizeFormQuestionType(type: string): string {
  const trimmed = type.trim();
  if (!trimmed) return FormQuestionType.ShortAnswer;
  const legacy = LEGACY_TYPE_ALIASES[trimmed];
  if (legacy) return legacy;
  return trimmed;
}

export function resolveFormQuestionCategory(type: string): FormQuestionCategory {
  const normalized = normalizeFormQuestionType(type);
  if (ACTION_TYPES.has(normalized)) return "action";
  if (STANDARDIZED_TYPES.has(normalized)) return "standardized";
  return "custom";
}

export function isFormQuestionTypeValue(type: string): type is FormQuestionTypeValue {
  return Object.values(FormQuestionType).includes(type as FormQuestionTypeValue);
}

/** Email and phone use a fixed field label; question title is not edited in the builder. */
export function isFixedLabelStandardizedType(type: string): boolean {
  const normalized = normalizeFormQuestionType(type);
  return (
    normalized === FormQuestionType.Email ||
    normalized === FormQuestionType.Phone
  );
}

/** First/last name show a read-only question title in focus-in (labels are not editable). */
export function isLockedQuestionTitleStandardizedType(type: string): boolean {
  const normalized = normalizeFormQuestionType(type);
  return (
    normalized === FormQuestionType.FirstName ||
    normalized === FormQuestionType.LastName
  );
}

/** First/last name are always required; the builder never exposes a required toggle for them. */
export function isAlwaysRequiredQuestionType(type: string): boolean {
  const normalized = normalizeFormQuestionType(type);
  return (
    normalized === FormQuestionType.FirstName ||
    normalized === FormQuestionType.LastName
  );
}
