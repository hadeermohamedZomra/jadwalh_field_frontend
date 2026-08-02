import { FormQuestionType, normalizeFormQuestionType } from "./form-question-type-enum";

/** Types that may appear at most once on a form (standardized palette). */
export const UNIQUE_STANDARDIZED_TYPES = new Set<string>([
  FormQuestionType.Address,
  FormQuestionType.CompanyName,
  FormQuestionType.Email,
  FormQuestionType.Phone,
  FormQuestionType.LeadSource,
]);

export function isUniqueStandardizedQuestionType(type: string): boolean {
  return UNIQUE_STANDARDIZED_TYPES.has(normalizeFormQuestionType(type));
}

export function collectUsedStandardizedTypes(
  sections: { questions: { type: string }[] }[],
): Set<string> {
  const used = new Set<string>();
  for (const section of sections) {
    for (const q of section.questions) {
      const normalized = normalizeFormQuestionType(q.type);
      if (UNIQUE_STANDARDIZED_TYPES.has(normalized)) {
        used.add(normalized);
      }
    }
  }
  return used;
}

export function isStandardizedTypeAvailable(
  type: string,
  usedTypes: Set<string>,
): boolean {
  const normalized = normalizeFormQuestionType(type);
  if (!UNIQUE_STANDARDIZED_TYPES.has(normalized)) return true;
  return !usedTypes.has(normalized);
}

/** Email/phone: cannot delete the only contact field; both present → either may be deleted. */
export function canDeleteStandardizedQuestion(
  type: string,
  sections: { questions: { id: string; type: string }[] }[],
): boolean {
  const normalized = normalizeFormQuestionType(type);
  if (normalized !== FormQuestionType.Email && normalized !== FormQuestionType.Phone) {
    return true;
  }

  let hasEmail = false;
  let hasPhone = false;
  for (const section of sections) {
    for (const q of section.questions) {
      const t = normalizeFormQuestionType(q.type);
      if (t === FormQuestionType.Email) hasEmail = true;
      if (t === FormQuestionType.Phone) hasPhone = true;
    }
  }

  if (normalized === FormQuestionType.Email) {
    return hasPhone;
  }
  if (normalized === FormQuestionType.Phone) {
    return hasEmail;
  }
  return true;
}
