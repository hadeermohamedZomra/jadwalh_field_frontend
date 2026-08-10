import type { IntlShape } from "react-intl";
import {
  FormQuestionType,
  normalizeFormQuestionType,
} from "./form-question-type-enum";

const SECTION_TITLE_KEY_BY_KIND = {
  generic: "settings.requestsBookings.defaultSectionTitle",
  contactInformation:
    "settings.requestsBookings.sectionTitle.contactInformation",
  confirmationMessage:
    "settings.requestsBookings.sectionTitle.confirmationMessage",
  serviceDetails: "settings.requestsBookings.sectionTitle.serviceDetails",
  selectService: "settings.requestsBookings.sectionTitle.selectService",
  scheduleAppointment:
    "settings.requestsBookings.sectionTitle.scheduleAppointment",
  assessmentBooking:
    "settings.requestsBookings.sectionTitle.assessmentBooking",
} as const;

type BuilderSectionTitleKind = keyof typeof SECTION_TITLE_KEY_BY_KIND;

const DEFAULT_SECTION_TITLE_VALUES: Record<BuilderSectionTitleKind, string[]> = {
  generic: ["New section", "قسم جديد"],
  contactInformation: [
    "Contact Information",
    "Contact information",
    "معلومات الاتصال",
  ],
  confirmationMessage: [
    "Confirmation Message",
    "Confirmation message",
    "رسالة التأكيد",
  ],
  serviceDetails: ["Service Details", "Service details", "تفاصيل الخدمة"],
  selectService: [
    "Select your service",
    "Select your services",
    "اختر خدمتك",
    "اختر خدماتك",
  ],
  scheduleAppointment: [
    "Schedule an Appointment",
    "Schedule Appointment",
    "Schedule appointment",
    "جدولة موعد",
    "حجز مهمة",
  ],
  assessmentBooking: ["Assessment Booking", "Assessment booking", "حجز تقييم"],
};

function getSectionTitleKind(params: {
  key?: string;
  sectionType?: string;
  questionTypes?: string[];
}): BuilderSectionTitleKind {
  const normalizedQuestionTypes = (params.questionTypes ?? []).map((type) =>
    normalizeFormQuestionType(type),
  );

  if (params.key === "contact") {
    return "contactInformation";
  }

  if (params.key === "confirmation" || params.sectionType === "confirmation") {
    return "confirmationMessage";
  }

  const isDefaultServiceDetailsSection = [
    FormQuestionType.LongAnswer,
    FormQuestionType.UploadImages,
    FormQuestionType.LeadSource,
  ].every((type) => normalizedQuestionTypes.includes(type));
  if (isDefaultServiceDetailsSection) {
    return "serviceDetails";
  }

  if (
    params.key === "select_service" ||
    normalizedQuestionTypes.includes(FormQuestionType.ProductsServices)
  ) {
    return "selectService";
  }

  if (params.sectionType === "booking") {
    if (normalizedQuestionTypes.includes(FormQuestionType.AssessmentBooking)) {
      return "assessmentBooking";
    }
    return "scheduleAppointment";
  }

  return "generic";
}

function localizedSectionTitle(
  intl: IntlShape,
  kind: BuilderSectionTitleKind,
): string {
  return intl.formatMessage({ id: SECTION_TITLE_KEY_BY_KIND[kind] });
}

function isKnownDefaultSectionTitle(title: string): boolean {
  const trimmed = title.trim();
  if (!trimmed) return false;
  return Object.values(DEFAULT_SECTION_TITLE_VALUES).some((values) =>
    values.includes(trimmed),
  );
}

export function getBuilderSectionTitle(
  intl: IntlShape,
  params: {
    key?: string;
    sectionType?: string;
    questionTypes?: string[];
  },
): string {
  return localizedSectionTitle(intl, getSectionTitleKind(params));
}

export function resolveHydratedSectionTitle(
  intl: IntlShape,
  params: {
    rawTitle?: string | null;
    key?: string;
    sectionType?: string;
    questionTypes?: string[];
  },
): string {
  const rawTitle = String(params.rawTitle ?? "").trim();
  if (!rawTitle || isKnownDefaultSectionTitle(rawTitle)) {
    return getBuilderSectionTitle(intl, params);
  }
  return rawTitle;
}
