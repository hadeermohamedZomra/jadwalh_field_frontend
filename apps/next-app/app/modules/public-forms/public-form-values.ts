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

export function isBookingFormType(type: string): boolean {
  return type === "job_booking" || type === "assessment_booking";
}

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
    case FormQuestionType.AssessmentBooking: {
      const booking = answer as PublicBookingValue | null;
      if (!booking?.date?.trim() || !booking?.slotId?.trim()) return true;
      return false;
    }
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
    case FormQuestionType.JobBooking:
    case FormQuestionType.AssessmentBooking: {
      if (!required) break;
      const booking = answer as PublicBookingValue | null;
      if (!booking?.date?.trim() || !booking?.slotId?.trim()) {
        return intl.formatMessage({ id: "settings.requestsBookings.fieldRequired" });
      }
      break;
    }
    case FormQuestionType.ProductsServices: {
      if (!required) break;
      const items = Array.isArray(answer) ? (answer as PublicProductSelection[]) : [];
      if (items.length === 0) {
        return intl.formatMessage({ id: "settings.requestsBookings.fieldRequired" });
      }
      break;
    }
  }

  return null;
}

export function serializePublicAnswer(
  question: HydratedBuilderQuestion,
  answer: PublicAnswer,
): unknown {
  switch (question.type) {
    case FormQuestionType.Email: {
      const email = (answer as PublicEmailValue) ?? { value: "", marketingConsent: false };
      return {
        value: email.value,
        marketing_consent: email.marketingConsent,
      };
    }
    case FormQuestionType.Phone: {
      const phone = (answer as PublicPhoneValue) ?? {
        countryCode: "",
        number: "",
        smsConsent: false,
      };
      return {
        country_code: phone.countryCode,
        number: phone.number,
        sms_consent: phone.smsConsent,
      };
    }
    case FormQuestionType.ProductsServices: {
      const items = Array.isArray(answer) ? (answer as PublicProductSelection[]) : [];
      return items.map((item) => ({
        product_id: item.productId,
        quantity: item.qty,
      }));
    }
    case FormQuestionType.JobBooking:
    case FormQuestionType.AssessmentBooking: {
      const booking = answer as PublicBookingValue | null;
      if (!booking) return null;
      return { date: booking.date, slot_id: booking.slotId };
    }
    case FormQuestionType.UploadImages: {
      const files = Array.isArray(answer)
        ? (answer as unknown as UploadedFile[])
        : [];
      return files.map((item) => ({
        name: item.name,
        size: item.size,
        url: item.url,
      }));
    }
    case FormQuestionType.DropdownMultiple:
    case FormQuestionType.Checkbox: {
      return Array.isArray(answer) ? answer : [];
    }
    case FormQuestionType.YesNo:
      return answer === true ? true : answer === false ? false : null;
    case FormQuestionType.Address:
    case FormQuestionType.Area:
      return answer;
    default:
      return typeof answer === "string" ? answer : answer ?? "";
  }
}
