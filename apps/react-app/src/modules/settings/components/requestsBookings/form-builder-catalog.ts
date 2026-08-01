import type { IconType } from "react-icons";
import type { FormType } from "@/services/forms-service";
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

export type FormQuestionCategory = "standardized" | "custom" | "action";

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
    type: "short_answer",
    category: "custom",
    labelKey: "settings.requestsBookings.palette.shortAnswer",
    icon: FiAlignLeft,
  },
  {
    type: "long_answer",
    category: "custom",
    labelKey: "settings.requestsBookings.palette.longAnswer",
    icon: FiType,
  },
  {
    type: "dropdown_multiple",
    category: "custom",
    labelKey: "settings.requestsBookings.palette.dropdownMultiple",
    icon: FiChevronDown,
  },
  {
    type: "dropdown_single",
    category: "custom",
    labelKey: "settings.requestsBookings.palette.dropdownSingle",
    icon: FiChevronDown,
  },
  {
    type: "checkbox",
    category: "custom",
    labelKey: "settings.requestsBookings.palette.checkbox",
    icon: FiCheckSquare,
  },
  {
    type: "radio",
    category: "custom",
    labelKey: "settings.requestsBookings.palette.radio",
    icon: FiCircle,
  },
  {
    type: "numerical",
    category: "custom",
    labelKey: "settings.requestsBookings.palette.numerical",
    icon: FiHash,
  },
  {
    type: "image_upload",
    category: "custom",
    labelKey: "settings.requestsBookings.palette.uploadImages",
    icon: FiImage,
  },
  {
    type: "yes_no",
    category: "custom",
    labelKey: "settings.requestsBookings.palette.yesNo",
    icon: FiToggleLeft,
  },
  {
    type: "date_picker",
    category: "custom",
    labelKey: "settings.requestsBookings.palette.datePicker",
    icon: FiCalendar,
  },
  {
    type: "area",
    category: "custom",
    labelKey: "settings.requestsBookings.palette.area",
    icon: FiMaximize2,
  },
];

export const FORM_BUILDER_STANDARDIZED_ITEMS: FormBuilderPaletteItem[] = [
  {
    type: "address",
    category: "standardized",
    labelKey: "settings.requestsBookings.palette.address",
    icon: FiMapPin,
  },
  {
    type: "company_name",
    category: "standardized",
    labelKey: "settings.requestsBookings.palette.companyName",
    icon: FiHome,
  },
  {
    type: "email",
    category: "standardized",
    labelKey: "settings.requestsBookings.palette.email",
    icon: FiMail,
  },
  {
    type: "phone_number",
    category: "standardized",
    labelKey: "settings.requestsBookings.palette.phoneNumber",
    icon: FiPhone,
  },
  {
    type: "lead_source",
    category: "standardized",
    labelKey: "settings.requestsBookings.palette.leadSource",
    icon: FiTag,
  },
];

export const FORM_BUILDER_ACTION_ITEMS: FormBuilderPaletteItem[] = [
  {
    type: "add_products_services",
    category: "action",
    labelKey: "settings.requestsBookings.palette.addProductsServices",
    icon: FiBriefcase,
  },
  {
    type: "add_job_booking",
    category: "action",
    labelKey: "settings.requestsBookings.palette.addJobBooking",
    descriptionKey:
      "settings.requestsBookings.palette.addJobBookingDescription",
    icon: FiCalendar,
    showInfo: true,
  },
  {
    type: "add_assessment_booking",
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
      (item) => item.type !== "add_job_booking",
    );
  }
  if (formType === "assessment_booking") {
    return FORM_BUILDER_ACTION_ITEMS.filter(
      (item) => item.type !== "add_assessment_booking",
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
  return ALL_PALETTE_ITEMS.find(
    (item) => item.category === category && item.type === type,
  );
}
