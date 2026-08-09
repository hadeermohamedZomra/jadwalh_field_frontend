import type { IntlShape } from "react-intl";
import type { FormDetail, FormQuestionDetail } from "@/services/forms-service";
import { findPaletteItem, type FormQuestionCategory } from "./form-builder-catalog";
import {
  FormQuestionType,
  isAlwaysRequiredQuestionType,
  normalizeFormQuestionType,
  resolveFormQuestionCategory,
} from "./form-question-type-enum";
import {
  createDefaultQuestionOptions,
  questionTypeUsesOptions,
  type FormQuestionOption,
} from "./form-builder-question-options";
import {
  defaultFormConfirmationMessageConfig,
  resolveHydratedConfirmationMessageConfig,
  type FormConfirmationMessageConfig,
} from "./form-builder-confirmation";
import { resolveHydratedQuestionTitle } from "./form-builder-question-titles";
import { resolveHydratedSectionTitle } from "./form-builder-section-titles";

export interface HydratedBuilderQuestion {
  id: string;
  category: FormQuestionCategory;
  type: string;
  label: string;
  questionTitle: string;
  required: boolean;
  isDeletable: boolean;
  settings?: unknown;
  products: unknown[];
  bookableUsers: unknown[];
  options: FormQuestionOption[];
  checkboxStackedOptions?: boolean;
}

export interface HydratedBuilderSection {
  id: string;
  key?: string;
  sectionType?: string;
  title: string;
  isDeletable: boolean;
  settings?: Record<string, unknown> | null;
  questions: HydratedBuilderQuestion[];
}

export interface HydratedFormData {
  sections: HydratedBuilderSection[];
  confirmation: FormConfirmationMessageConfig;
  confirmationSectionId?: string;
}

function mapApiOptions(
  question: FormQuestionDetail,
  intl: IntlShape,
): FormQuestionOption[] {
  const type = normalizeFormQuestionType(question.type);
  const rawOptions = Array.isArray(question.options) ? question.options : [];
  if (rawOptions.length > 0) {
    return rawOptions.map((o, index) => {
      const option: FormQuestionOption = {
        id: o.id != null ? String(o.id) : `opt_${question.id}_${index + 1}`,
        label: String(o.label ?? o.value ?? o.title ?? ""),
      };
      if (type === FormQuestionType.LeadSource) {
        option.lead_source_id =
          o.lead_source_id != null && Number(o.lead_source_id) > 0
            ? Number(o.lead_source_id)
            : undefined;
      } else if (o.lead_source_id != null && Number(o.lead_source_id) > 0) {
        option.lead_source_id = Number(o.lead_source_id);
      }
      return option;
    });
  }
  if (questionTypeUsesOptions(type)) {
    return createDefaultQuestionOptions(intl, type);
  }
  return [];
}

function mapApiQuestion(
  question: FormQuestionDetail,
  intl: IntlShape,
): HydratedBuilderQuestion {
  const type = normalizeFormQuestionType(question.type);
  const category = resolveFormQuestionCategory(type);
  const paletteItem = findPaletteItem(category, type);
  const label = paletteItem
    ? intl.formatMessage({ id: paletteItem.labelKey })
    : type;
  const options = mapApiOptions(question, intl);
  // Address / email / phone: always keep the API `title` as-is (no frontend rewrite).
  const keepRawBackendTitle =
    type === FormQuestionType.Address ||
    type === FormQuestionType.Email ||
    type === FormQuestionType.Phone;
  const rawTitle = String(question.title ?? "").trim();
  const questionTitle = keepRawBackendTitle
    ? rawTitle || label
    : resolveHydratedQuestionTitle(intl, {
        rawTitle: question.title,
        type,
        fallbackLabel: label,
      });
  return {
    id: String(question.id),
    category,
    type,
    label,
    questionTitle,
    required: isAlwaysRequiredQuestionType(type)
      ? true
      : question.is_required === true,
    isDeletable: question.is_deletable !== false,
    settings: question.settings,
    products: Array.isArray(question.products) ? question.products : [],
    bookableUsers: Array.isArray(question.bookable_users)
      ? question.bookable_users
      : [],
    options,
    checkboxStackedOptions:
      type === FormQuestionType.Checkbox && options.length > 0 ? false : undefined,
  };
}

export function hydrateFormFromDetail(
  form: FormDetail,
  intl: IntlShape,
): HydratedFormData {
  const sections: HydratedBuilderSection[] = [];
  let confirmation = defaultFormConfirmationMessageConfig();
  let confirmationSectionId: string | undefined;

  const orderedSections = [...(form.sections ?? [])].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0),
  );

  for (const section of orderedSections) {
    if (section.section_type === "confirmation") {
      confirmationSectionId = String(section.id);
      const settings = (section.settings ?? {}) as Record<string, unknown>;
      const messageTitle = String(settings.message_title ?? "").trim();
      const messageDescription = String(settings.message_description ?? "").trim();
      const redirectUrl = String(settings.custom_page_url ?? "").trim();
      confirmation = resolveHydratedConfirmationMessageConfig(intl, {
        messageTitle: messageTitle || confirmation.messageTitle,
        messageDescription: messageDescription || confirmation.messageDescription,
        redirectUrl: redirectUrl || confirmation.redirectUrl,
      });
      continue;
    }
    const questions = [...(section.questions ?? [])]
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
      .map((q) => mapApiQuestion(q, intl));
    sections.push({
      id: String(section.id),
      key: section.key,
      sectionType: section.section_type,
      title: resolveHydratedSectionTitle(intl, {
        rawTitle: section.title,
        key: section.key,
        sectionType: section.section_type,
        questionTypes: questions.map((question) => question.type),
      }),
      isDeletable: section.is_deletable !== false,
      settings: section.settings ?? null,
      questions,
    });
  }

  const contentSections = sections.filter(
    (section) => section.sectionType !== "booking",
  );
  const bookingSections = sections.filter(
    (section) => section.sectionType === "booking",
  );

  return {
    sections: [...contentSections, ...bookingSections],
    confirmation,
    confirmationSectionId,
  };
}
