import type { IntlShape } from "react-intl";
import { getBrowserDialCode } from "@jadwalh-field/utils";
import { FORM_REGEX_VALIDATORS } from "@/app/constants/FormConstants";
import type { UploadedFile } from "@/app/components/FileUpload";
import type { HydratedBuilderQuestion } from "@/app/modules/form-builder-shared/form-builder-hydrate";
import {
  AddressFieldKey,
  resolveAddressFieldEntries,
  type AddressFieldKeyValue,
} from "@/app/modules/form-builder-shared/form-builder-address-settings";
import { FormQuestionType } from "@/app/modules/form-builder-shared/form-question-type-enum";

export interface PublicEmailValue {
  value: string;
  marketingConsent: boolean;
}

export interface PublicPhoneValue {
  countryCode: string;
  number: string;
  smsConsent: boolean;
}

export type PublicAddressValue = Partial<Record<AddressFieldKeyValue, string>>;

export interface PublicAreaValue {
  length: string;
  width: string;
  unit: string;
}

export interface PublicProductSelection {
  productId: number;
  qty: number;
}

export interface PublicBookingValue {
  date: string;
  slotId: string;
}

export type PublicAnswer =
  | string
  | string[]
  | boolean
  | null
  | PublicEmailValue
  | PublicPhoneValue
  | PublicAddressValue
  | PublicAreaValue
  | PublicProductSelection[]
  | PublicBookingValue
  | UploadedFile[];

export type PublicFormAnswers = Record<string, PublicAnswer>;

export function isBookingQuestionType(type: string): boolean {
  return (
    type === FormQuestionType.JobBooking ||
    type === FormQuestionType.AssessmentBooking
  );
}

export function defaultAnswerForQuestion(
  question: HydratedBuilderQuestion,
): PublicAnswer {
  switch (question.type) {
    case FormQuestionType.Email:
      return { value: "", marketingConsent: false };
    case FormQuestionType.Phone:
      return { countryCode: getBrowserDialCode(), number: "", smsConsent: false };
    case FormQuestionType.Address:
      return Object.fromEntries(
        resolveAddressFieldEntries(question.settings).map((entry) => [entry.key, ""]),
      ) as PublicAddressValue;
    case FormQuestionType.DropdownMultiple:
    case FormQuestionType.Checkbox:
      return [];
    case FormQuestionType.YesNo:
      return null;
    case FormQuestionType.Area:
      return { length: "", width: "", unit: "" };
    case FormQuestionType.ProductsServices:
      return [];
    case FormQuestionType.JobBooking:
    case FormQuestionType.AssessmentBooking:
      return null;
    default:
      return "";
  }
}

function stripNonDigits(value: string): string {
  return value.replace(/\D/g, "");
}

function isAnswerEmpty(question: HydratedBuilderQuestion, answer: PublicAnswer): boolean {
  switch (question.type) {
    case FormQuestionType.Email: {
      const email = answer as PublicEmailValue | null;
      return !email || String(email.value ?? "").trim() === "";
    }
    case FormQuestionType.Phone: {
      const phone = answer as PublicPhoneValue | null;
      return !phone || String(phone.number ?? "").trim() === "";
    }
    case FormQuestionType.Address: {
      const address = (answer as PublicAddressValue) ?? {};
      return resolveAddressFieldEntries(question.settings).some(
        (entry) =>
          entry.key !== AddressFieldKey.Unit &&
          String(address[entry.key] ?? "").trim() === "",
      );
    }
    case FormQuestionType.DropdownMultiple:
    case FormQuestionType.Checkbox:
    case FormQuestionType.ProductsServices: {
      const items = Array.isArray(answer) ? answer : [];
      return items.length === 0;
    }
    case FormQuestionType.YesNo:
      return answer == null;
    case FormQuestionType.JobBooking:
    case FormQuestionType.AssessmentBooking:
      return answer == null;
    case FormQuestionType.Area: {
      const area = answer as PublicAreaValue | null;
      if (!area) return true;
      return (
        String(area.length ?? "").trim() === "" ||
        String(area.width ?? "").trim() === "" ||
        String(area.unit ?? "").trim() === ""
      );
    }
    case FormQuestionType.UploadImages: {
      const files = Array.isArray(answer)
        ? (answer as unknown as UploadedFile[])
        : [];
      return files.length === 0;
    }
    default:
      return String(answer ?? "").trim() === "";
  }
}

export function validatePublicAnswer(
  question: HydratedBuilderQuestion,
  answer: PublicAnswer,
  intl: IntlShape,
): string | null {
  const required = question.required || isBookingQuestionType(question.type);
  if (required && isAnswerEmpty(question, answer)) {
    return intl.formatMessage({ id: "settings.requestsBookings.fieldRequired" });
  }

  switch (question.type) {
    case FormQuestionType.Email: {
      const email = answer as PublicEmailValue | null;
      const value = String(email?.value ?? "").trim();
      if (value && !FORM_REGEX_VALIDATORS.validEmail.test(value)) {
        return intl.formatMessage({ id: "publicForm.invalidEmail" });
      }
      break;
    }
    case FormQuestionType.Phone: {
      const phone = answer as PublicPhoneValue | null;
      const digits = stripNonDigits(String(phone?.number ?? ""));
      if (digits && digits.length < 7) {
        return intl.formatMessage({ id: "publicForm.invalidPhone" });
      }
      break;
    }
    case FormQuestionType.Numerical: {
      const value = String(answer ?? "").trim();
      if (value && !Number.isFinite(Number(value))) {
        return intl.formatMessage({ id: "publicForm.invalidNumber" });
      }
      break;
    }
  }

  return null;
}
