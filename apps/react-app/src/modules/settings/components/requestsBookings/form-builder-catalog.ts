import type { IconType } from "react-icons";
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

export function getFormBuilderActionItems(): FormBuilderPaletteItem[] {
  return FORM_BUILDER_ACTION_ITEMS;
}

const BOOKING_ACTION_TYPES: readonly string[] = [
  FormQuestionType.JobBooking,
  FormQuestionType.AssessmentBooking,
];

/** Booking questions (job / assessment) are locked into their own end-of-form section. */
export function isBookingActionType(type: string): boolean {
  return BOOKING_ACTION_TYPES.includes(normalizeFormQuestionType(type));
}

/**
 * Action palette items that must be disabled: every action is a singleton and
 * only one booking type (job XOR assessment) is allowed per form.
 */
export function collectDisabledActionTypes(
  sections: ReadonlyArray<{ questions: ReadonlyArray<{ type: string }> }>,
): Set<string> {
  const disabled = new Set<string>();
  let usedBookingType: string | null = null;
  let hasProductsServices = false;
  for (const section of sections) {
    for (const question of section.questions) {
      const type = normalizeFormQuestionType(question.type);
      if (
        type === FormQuestionType.ProductsServices ||
        BOOKING_ACTION_TYPES.includes(type)
      ) {
        disabled.add(type);
        if (type === FormQuestionType.ProductsServices) {
          hasProductsServices = true;
        }
        if (BOOKING_ACTION_TYPES.includes(type)) usedBookingType = type;
      }
    }
  }
  if (usedBookingType) {
    for (const bookingType of BOOKING_ACTION_TYPES) {
      if (bookingType !== usedBookingType) disabled.add(bookingType);
    }
  }
  if (usedBookingType === FormQuestionType.AssessmentBooking) {
    disabled.add(FormQuestionType.ProductsServices);
  }
  if (hasProductsServices) {
    disabled.add(FormQuestionType.AssessmentBooking);
  }
  return disabled;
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
