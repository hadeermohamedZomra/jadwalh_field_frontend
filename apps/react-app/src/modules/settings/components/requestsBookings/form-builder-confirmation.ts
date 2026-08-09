import type { IntlShape } from "react-intl";
import { FORM_REGEX_VALIDATORS } from "@/constants/FormConstants";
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
  return (
    normalizeFormQuestionType(type) === FormQuestionType.ConfirmationMessage
  );
}

export function defaultFormConfirmationMessageConfig(): FormConfirmationMessageConfig {
  return {
    messageTitle: "",
    messageDescription: "",
    redirectUrl: "",
  };
}

export function resolveHydratedConfirmationMessageConfig(
  _intl: IntlShape,
  config: FormConfirmationMessageConfig,
): FormConfirmationMessageConfig {
  const defaults = defaultFormConfirmationMessageConfig();
  const messageTitle = config.messageTitle.trim();
  const messageDescription = config.messageDescription.trim();

  return {
    ...config,
    messageTitle: !messageTitle ? defaults.messageTitle : config.messageTitle,
    messageDescription:
      !messageDescription ? defaults.messageDescription : config.messageDescription,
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
