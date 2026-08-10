import type { IntlShape } from "react-intl";
import {
  FormQuestionType,
  normalizeFormQuestionType,
} from "./form-question-type-enum";

const QUESTION_TITLE_KEY_BY_TYPE: Partial<Record<string, string>> = {
  [FormQuestionType.LongAnswer]:
    "settings.requestsBookings.questionTitle.provideDetails",
  [FormQuestionType.UploadImages]:
    "settings.requestsBookings.questionTitle.shareWorkImages",
  [FormQuestionType.LeadSource]:
    "settings.requestsBookings.questionTitle.howDidYouHear",
  [FormQuestionType.ProductsServices]:
    "settings.requestsBookings.questionTitle.selectServices",
  [FormQuestionType.JobBooking]:
    "settings.requestsBookings.questionTitle.scheduleJobBooking",
  [FormQuestionType.AssessmentBooking]:
    "settings.requestsBookings.questionTitle.scheduleAssessment",
};

const KNOWN_DEFAULT_QUESTION_TITLES: Record<string, string[]> = {
  generic: ["Question", "سؤال"],
  [FormQuestionType.LongAnswer]: [
    "Please provide as much information as you can",
    "يرجى تقديم أكبر قدر ممكن من المعلومات",
  ],
  [FormQuestionType.UploadImages]: [
    "Share images of the work to be done",
    "شارك صورًا للعمل المطلوب إنجازه",
  ],
  [FormQuestionType.LeadSource]: [
    "How did you hear about us?",
    "كيف تعرفت علينا؟",
  ],
  [FormQuestionType.ProductsServices]: [
    "Select your service",
    "Select your services",
    "اختر خدمتك",
    "اختر خدماتك",
  ],
  [FormQuestionType.JobBooking]: [
    "Choose a date and time",
    "اختيار تاريخ ووقت",
    "Schedule job booking",
    "جدولة حجز مهمة",
  ],
  [FormQuestionType.AssessmentBooking]: [
    "Choose a date and time",
    "اختيار تاريخ ووقت",
    "Schedule an assessment",
    "جدولة تقييم",
  ],
};

const ACTION_DEFAULT_TITLE_GROUPS: Array<{
  types: string[];
  messageId: string;
  values: string[];
}> = [
  {
    types: [FormQuestionType.ProductsServices],
    messageId: "settings.requestsBookings.questionTitle.selectService",
    values: ["Select your service", "اختر خدمتك"],
  },
  {
    types: [FormQuestionType.ProductsServices],
    messageId: "settings.requestsBookings.questionTitle.selectServices",
    values: ["Select your services", "اختر خدماتك"],
  },
  {
    types: [FormQuestionType.JobBooking],
    messageId: "settings.requestsBookings.questionTitle.scheduleJobBooking",
    values: ["Schedule job booking", "جدولة حجز مهمة"],
  },
  {
    types: [FormQuestionType.AssessmentBooking],
    messageId: "settings.requestsBookings.questionTitle.scheduleAssessment",
    values: ["Schedule an assessment", "جدولة تقييم"],
  },
  {
    types: [FormQuestionType.JobBooking, FormQuestionType.AssessmentBooking],
    messageId: "settings.requestsBookings.questionTitle.chooseDateTime",
    values: ["Choose a date and time", "اختيار تاريخ ووقت"],
  },
];

function localizedKnownQuestionTitle(
  intl: IntlShape,
  normalizedType: string,
  rawTitle?: string,
): string | null {
  const actionGroup = rawTitle
    ? ACTION_DEFAULT_TITLE_GROUPS.find(
        (group) =>
          group.types.includes(normalizedType) && group.values.includes(rawTitle),
      )
    : undefined;
  if (actionGroup) {
    return intl.formatMessage({ id: actionGroup.messageId });
  }
  const messageId = QUESTION_TITLE_KEY_BY_TYPE[normalizedType];
  return messageId ? intl.formatMessage({ id: messageId }) : null;
}

function isKnownDefaultQuestionTitle(rawTitle: string, normalizedType: string): boolean {
  const genericDefaults = KNOWN_DEFAULT_QUESTION_TITLES.generic;
  const typedDefaults = KNOWN_DEFAULT_QUESTION_TITLES[normalizedType] ?? [];
  return [...genericDefaults, ...typedDefaults].includes(rawTitle);
}

export function getDefaultBuilderQuestionTitle(
  intl: IntlShape,
  type: string,
): string {
  return (
    localizedKnownQuestionTitle(intl, normalizeFormQuestionType(type)) ??
    intl.formatMessage({
      id: "settings.requestsBookings.defaultQuestionTitle",
    })
  );
}

export function resolveHydratedQuestionTitle(
  intl: IntlShape,
  params: {
    rawTitle?: string | null;
    type: string;
    fallbackLabel: string;
  },
): string {
  const normalizedType = normalizeFormQuestionType(params.type);
  const rawTitle = String(params.rawTitle ?? "").trim();

  if (!rawTitle) {
    return (
      localizedKnownQuestionTitle(intl, normalizedType) ?? params.fallbackLabel
    );
  }

  if (!isKnownDefaultQuestionTitle(rawTitle, normalizedType)) {
    return rawTitle;
  }

  const localizedTypedTitle = localizedKnownQuestionTitle(
    intl,
    normalizedType,
    rawTitle,
  );
  if (localizedTypedTitle) {
    return localizedTypedTitle;
  }

  return intl.formatMessage({
    id: "settings.requestsBookings.defaultQuestionTitle",
  });
}
