import type { IntlShape } from "react-intl";
import {
  FormQuestionType,
  normalizeFormQuestionType,
} from "./form-question-type-enum";
import { UNIQUE_STANDARDIZED_TYPES } from "./form-builder-standardized-rules";

export interface FormStructureValidationSection {
  id: string;
  key?: string;
  sectionType?: string;
  questions: {
    id: string;
    type: string;
    required: boolean;
    title?: string;
    products?: unknown[];
  }[];
}

export interface FormStructureValidationResult {
  valid: boolean;
  formErrors: string[];
  sectionErrors: Record<string, string[]>;
  confirmationErrors: string[];
}

/** Types that may appear at most once on the entire form (backend singleton list). */
export const FORM_SINGLETON_QUESTION_TYPES = new Set<string>([
  ...UNIQUE_STANDARDIZED_TYPES,
  FormQuestionType.FirstName,
  FormQuestionType.LastName,
  FormQuestionType.ProductsServices,
  FormQuestionType.JobBooking,
  FormQuestionType.AssessmentBooking,
]);

const ACTION_BOOKING_TYPES = new Set<string>([
  FormQuestionType.JobBooking,
  FormQuestionType.AssessmentBooking,
]);

function msg(
  intl: IntlShape,
  id: string,
  values?: Record<string, string>,
): string {
  return intl.formatMessage({ id }, values);
}

function pushSectionError(
  map: Record<string, string[]>,
  sectionId: string,
  message: string,
) {
  map[sectionId] = [...(map[sectionId] ?? []), message];
}

function countQuestionType(
  sections: FormStructureValidationSection[],
  type: string,
): number {
  const normalized = normalizeFormQuestionType(type);
  let count = 0;
  for (const section of sections) {
    for (const q of section.questions) {
      if (normalizeFormQuestionType(q.type) === normalized) count += 1;
    }
  }
  return count;
}

function formHasQuestionType(
  sections: FormStructureValidationSection[],
  type: string,
): boolean {
  return countQuestionType(sections, type) > 0;
}

function findSectionByKey(
  sections: FormStructureValidationSection[],
  key: string,
): FormStructureValidationSection | undefined {
  return sections.find((s) => s.key === key);
}

export const CONTACT_SECTION_KEY = "contact";

export function validateFormStructure(
  sections: FormStructureValidationSection[],
  intl: IntlShape,
): FormStructureValidationResult {
  const formErrors: string[] = [];
  const sectionErrors: Record<string, string[]> = {};
  const confirmationErrors: string[] = [];

  const contactSection = findSectionByKey(sections, "contact");
  if (!contactSection) {
    formErrors.push(
      msg(intl, "settings.requestsBookings.structureValidation.contactSectionRequired"),
    );
  }

  if (!formHasQuestionType(sections, FormQuestionType.FirstName)) {
    formErrors.push(
      msg(intl, "settings.requestsBookings.structureValidation.firstNameRequired"),
    );
  } else if (
    sections.some((section) =>
      section.questions.some(
        (q) =>
          normalizeFormQuestionType(q.type) === FormQuestionType.FirstName &&
          !q.required,
      ),
    )
  ) {
    formErrors.push(
      msg(
        intl,
        "settings.requestsBookings.structureValidation.firstNameMustBeRequired",
      ),
    );
  }

  if (!formHasQuestionType(sections, FormQuestionType.LastName)) {
    formErrors.push(
      msg(intl, "settings.requestsBookings.structureValidation.lastNameRequired"),
    );
  } else if (
    sections.some((section) =>
      section.questions.some(
        (q) =>
          normalizeFormQuestionType(q.type) === FormQuestionType.LastName &&
          !q.required,
      ),
    )
  ) {
    formErrors.push(
      msg(
        intl,
        "settings.requestsBookings.structureValidation.lastNameMustBeRequired",
      ),
    );
  }

  const hasEmail = formHasQuestionType(sections, FormQuestionType.Email);
  const hasPhone = formHasQuestionType(sections, FormQuestionType.Phone);
  if (!hasEmail && !hasPhone) {
    formErrors.push(
      msg(intl, "settings.requestsBookings.structureValidation.emailOrPhoneRequired"),
    );
  } else if (contactSection) {
    const contactHasEmail = contactSection.questions.some(
      (q) => normalizeFormQuestionType(q.type) === FormQuestionType.Email,
    );
    const contactHasPhone = contactSection.questions.some(
      (q) => normalizeFormQuestionType(q.type) === FormQuestionType.Phone,
    );
    if (!contactHasEmail && !contactHasPhone) {
      pushSectionError(
        sectionErrors,
        contactSection.id,
        msg(
          intl,
          "settings.requestsBookings.structureValidation.emailOrPhoneInContact",
        ),
      );
    }
  }

  const typeCounts = new Map<string, number>();
  const typeFirstSection = new Map<string, string>();
  for (const section of sections) {
    for (const q of section.questions) {
      const t = normalizeFormQuestionType(q.type);
      if (!FORM_SINGLETON_QUESTION_TYPES.has(t)) continue;
      typeCounts.set(t, (typeCounts.get(t) ?? 0) + 1);
      if (!typeFirstSection.has(t)) {
        typeFirstSection.set(t, section.id);
      }
    }
  }
  for (const [type, count] of typeCounts) {
    if (count <= 1) continue;
    const sectionId = typeFirstSection.get(type);
    if (!sectionId) continue;
    pushSectionError(
      sectionErrors,
      sectionId,
      msg(intl, "settings.requestsBookings.structureValidation.singletonDuplicate", {
        type,
      }),
    );
  }

  const hasAssessment = formHasQuestionType(
    sections,
    FormQuestionType.AssessmentBooking,
  );
  const hasJob = formHasQuestionType(sections, FormQuestionType.JobBooking);
  const hasProducts = formHasQuestionType(
    sections,
    FormQuestionType.ProductsServices,
  );

  if (hasAssessment && (hasJob || hasProducts)) {
    formErrors.push(
      msg(
        intl,
        "settings.requestsBookings.structureValidation.assessmentBookingConflict",
      ),
    );
  }

  if (hasJob && !hasProducts) {
    formErrors.push(
      msg(
        intl,
        "settings.requestsBookings.structureValidation.jobBookingNeedsProducts",
      ),
    );
  }

  for (const section of sections) {
    const hasEmptyTitleQuestion = section.questions.some(
      (question) => !(question.title ?? "").trim(),
    );
    if (hasEmptyTitleQuestion) {
      pushSectionError(
        sectionErrors,
        section.id,
        msg(
          intl,
          "settings.requestsBookings.structureValidation.questionTitleRequired",
        ),
      );
    }
  }

  for (const section of sections) {
    const emptyProductsQuestion = section.questions.some(
      (question) =>
        normalizeFormQuestionType(question.type) ===
          FormQuestionType.ProductsServices &&
        (question.products?.length ?? 0) === 0,
    );
    if (emptyProductsQuestion) {
      pushSectionError(
        sectionErrors,
        section.id,
        msg(
          intl,
          "settings.requestsBookings.structureValidation.productsRequired",
        ),
      );
    }
  }

  for (const section of sections) {
    if (section.sectionType !== "booking") continue;
    const actionCount = section.questions.filter((q) =>
      ACTION_BOOKING_TYPES.has(normalizeFormQuestionType(q.type)),
    ).length;
    if (actionCount !== 1 || section.questions.length !== 1) {
      pushSectionError(
        sectionErrors,
        section.id,
        msg(
          intl,
          "settings.requestsBookings.structureValidation.bookingSectionOneAction",
        ),
      );
    }
  }

  const valid =
    formErrors.length === 0 &&
    confirmationErrors.length === 0 &&
    Object.keys(sectionErrors).length === 0;

  return { valid, formErrors, sectionErrors, confirmationErrors };
}
