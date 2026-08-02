import type { IconType } from "react-icons";
import type { FormType } from "@/services/forms-service";
import {
  FormQuestionType,
  normalizeFormQuestionType,
  resolveFormQuestionCategory,
  type FormQuestionCategory,
} from "./form-question-type-enum";
import {
  FiCalendar,
  FiCheckSquare,
  FiChevronDown,
  FiCircle,
  FiHash,
  FiImage,
  FiMapPin,
  FiMaximize2,
  FiToggleLeft,
  FiType,
  FiAlignLeft,
  FiBriefcase,
  FiClipboard,
  FiMail,
  FiPhone,
  FiTag,
  FiHome,
} from "react-icons/fi";

export type { FormQuestionCategory } from "./form-question-type-enum";

export interface FormBuilderPaletteItem {
  type: string;
  category: FormQuestionCategory;
  labelKey: string;
  descriptionKey?: string;
  icon: IconType;
  /** Show info tooltip beside label (booking actions). */
  showInfo?: boolean;
}

export const FORM_BUILDER_CUSTOM_ITEMS: FormBuilderPaletteItem[] = [
  {
    type: FormQuestionType.ShortAnswer,
    category: "custom",
    labelKey: "settings.requestsBookings.palette.shortAnswer",
    icon: FiAlignLeft,
  },
  {
    type: FormQuestionType.LongAnswer,
    category: "custom",
    labelKey: "settings.requestsBookings.palette.longAnswer",
    icon: FiType,
  },
  {
    type: FormQuestionType.DropdownMultiple,
    category: "custom",
    labelKey: "settings.requestsBookings.palette.dropdownMultiple",
    icon: FiChevronDown,
  },
  {
    type: FormQuestionType.DropdownSingle,
    category: "custom",
    labelKey: "settings.requestsBookings.palette.dropdownSingle",
    icon: FiChevronDown,
  },
  {
    type: FormQuestionType.Checkbox,
    category: "custom",
    labelKey: "settings.requestsBookings.palette.checkbox",
    icon: FiCheckSquare,
  },
  {
    type: FormQuestionType.Radio,
    category: "custom",
    labelKey: "settings.requestsBookings.palette.radio",
    icon: FiCircle,
  },
  {
    type: FormQuestionType.Numerical,
    category: "custom",
    labelKey: "settings.requestsBookings.palette.numerical",
    icon: FiHash,
  },
  {
    type: FormQuestionType.UploadImages,
    category: "custom",
    labelKey: "settings.requestsBookings.palette.uploadImages",
    icon: FiImage,
  },
  {
    type: FormQuestionType.YesNo,
    category: "custom",
    labelKey: "settings.requestsBookings.palette.yesNo",
    icon: FiToggleLeft,
  },
  {
    type: FormQuestionType.Date,
    category: "custom",
    labelKey: "settings.requestsBookings.palette.datePicker",
    icon: FiCalendar,
  },
  {
    type: FormQuestionType.Area,
    category: "custom",
    labelKey: "settings.requestsBookings.palette.area",
    icon: FiMaximize2,
  },
];

export const FORM_BUILDER_STANDARDIZED_ITEMS: FormBuilderPaletteItem[] = [
  {
    type: FormQuestionType.Address,
    category: "standardized",
    labelKey: "settings.requestsBookings.palette.address",
    icon: FiMapPin,
  },
  {
    type: FormQuestionType.CompanyName,
    category: "standardized",
    labelKey: "settings.requestsBookings.palette.companyName",
    icon: FiHome,
  },
  {
    type: FormQuestionType.Email,
    category: "standardized",
    labelKey: "settings.requestsBookings.palette.email",
    icon: FiMail,
  },
  {
    type: FormQuestionType.Phone,
    category: "standardized",
    labelKey: "settings.requestsBookings.palette.phoneNumber",
    icon: FiPhone,
  },
  {
    type: FormQuestionType.LeadSource,
    category: "standardized",
    labelKey: "settings.requestsBookings.palette.leadSource",
    icon: FiTag,
  },
];

export const FORM_BUILDER_ACTION_ITEMS: FormBuilderPaletteItem[] = [
  {
    type: FormQuestionType.ProductsServices,
    category: "action",
    labelKey: "settings.requestsBookings.palette.addProductsServices",
    icon: FiBriefcase,
  },
  {
    type: FormQuestionType.JobBooking,
    category: "action",
    labelKey: "settings.requestsBookings.palette.addJobBooking",
    descriptionKey:
      "settings.requestsBookings.palette.addJobBookingDescription",
    icon: FiCalendar,
    showInfo: true,
  },
  {
    type: FormQuestionType.AssessmentBooking,
    category: "action",
    labelKey: "settings.requestsBookings.palette.addAssessment",
    descriptionKey:
      "settings.requestsBookings.palette.addAssessmentDescription",
    icon: FiClipboard,
    showInfo: true,
  },
];

export function getFormBuilderActionItems(
  formType: FormType | undefined,
): FormBuilderPaletteItem[] {
  if (formType === "job_booking") {
    return FORM_BUILDER_ACTION_ITEMS.filter(
      (item) => item.type !== FormQuestionType.JobBooking,
    );
  }
  if (formType === "assessment_booking") {
    return FORM_BUILDER_ACTION_ITEMS.filter(
      (item) => item.type !== FormQuestionType.AssessmentBooking,
    );
  }
  return FORM_BUILDER_ACTION_ITEMS;
}

const ALL_PALETTE_ITEMS: FormBuilderPaletteItem[] = [
  ...FORM_BUILDER_CUSTOM_ITEMS,
  ...FORM_BUILDER_STANDARDIZED_ITEMS,
  ...FORM_BUILDER_ACTION_ITEMS,
];

export function findPaletteItem(
  category: FormQuestionCategory,
  type: string,
): FormBuilderPaletteItem | undefined {
  const normalized = normalizeFormQuestionType(type);
  const resolvedCategory = resolveFormQuestionCategory(normalized);
  const matchCategory = category || resolvedCategory;
  return (
    ALL_PALETTE_ITEMS.find(
      (item) => item.type === normalized && item.category === matchCategory,
    ) ?? ALL_PALETTE_ITEMS.find((item) => item.type === normalized)
  );
}

export { FormQuestionType } from "./form-question-type-enum";
