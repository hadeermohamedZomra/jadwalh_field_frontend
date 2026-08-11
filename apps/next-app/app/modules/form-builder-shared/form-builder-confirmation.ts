import type { IntlShape } from "react-intl";
import { FORM_REGEX_VALIDATORS } from "@/app/constants/FormConstants";
import {
  FormQuestionType,
  normalizeFormQuestionType,
} from "./form-question-type-enum";

export interface FormConfirmationMessageConfig {
  messageTitle: string;
  messageDescription: string;
  redirectUrl: string;
}

export function isConfirmationMessageQuestionType(type: string): boolean {
  return normalizeFormQuestionType(type) === FormQuestionType.ConfirmationMessage;
}

export function defaultFormConfirmationMessageConfig(
  intl: IntlShape,
): FormConfirmationMessageConfig {
  return {
    messageTitle: intl.formatMessage({
      id: "settings.requestsBookings.confirmation.defaultTitle",
    }),
    messageDescription: intl.formatMessage({
      id: "settings.requestsBookings.confirmation.defaultDescription",
    }),
    redirectUrl: "",
  };
}

const DEFAULT_CONFIRMATION_MESSAGE_TITLES = ["Message title", "عنوان الرسالة"];
const DEFAULT_CONFIRMATION_MESSAGE_DESCRIPTIONS = ["Description", "الوصف"];

export function resolveHydratedConfirmationMessageConfig(
  intl: IntlShape,
  config: FormConfirmationMessageConfig,
): FormConfirmationMessageConfig {
  const defaults = defaultFormConfirmationMessageConfig(intl);
  const messageTitle = config.messageTitle.trim();
  const messageDescription = config.messageDescription.trim();

  return {
    ...config,
    messageTitle:
      !messageTitle || DEFAULT_CONFIRMATION_MESSAGE_TITLES.includes(messageTitle)
        ? defaults.messageTitle
        : config.messageTitle,
    messageDescription:
      !messageDescription ||
      DEFAULT_CONFIRMATION_MESSAGE_DESCRIPTIONS.includes(messageDescription)
        ? defaults.messageDescription
        : config.messageDescription,
  };
}

export function isValidConfirmationRedirectUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  return FORM_REGEX_VALIDATORS.url.test(trimmed);
}

export function hasConfirmationRedirect(
  config: FormConfirmationMessageConfig,
): boolean {
  const trimmed = config.redirectUrl.trim();
  return trimmed.length > 0 && isValidConfirmationRedirectUrl(trimmed);
}

/** Map API confirmation layout question into editor state. */
export function confirmationConfigFromApiQuestion(raw: {
  type?: string;
  question_title?: string;
  questionTitle?: string;
  message_title?: string;
  message_description?: string;
  description?: string;
  redirect_url?: string;
  confirmation_redirect_url?: string;
}): FormConfirmationMessageConfig | null {
  if (!raw.type || !isConfirmationMessageQuestionType(String(raw.type))) {
    return null;
  }
  const messageTitle = String(
    raw.message_title ?? raw.question_title ?? raw.questionTitle ?? "",
  ).trim();
  const messageDescription = String(
    raw.message_description ?? raw.description ?? "",
  ).trim();
  const redirectUrl = String(
    raw.redirect_url ?? raw.confirmation_redirect_url ?? "",
  ).trim();
  return {
    messageTitle,
    messageDescription,
    redirectUrl,
  };
}
