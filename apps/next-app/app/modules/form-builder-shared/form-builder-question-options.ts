import type { IntlShape } from "react-intl";
import { FormQuestionType } from "./form-question-type-enum";

export interface FormQuestionOption {
  id: string;
  label: string;
  /** Lead-source question only: the backend lead source id (distinct from `id`). */
  lead_source_id?: number;
}

export function questionTypeUsesOptions(type: string): boolean {
  return (
    type === FormQuestionType.DropdownSingle ||
    type === FormQuestionType.DropdownMultiple ||
    type === FormQuestionType.Radio ||
    type === FormQuestionType.Checkbox
  );
}

export function createDefaultQuestionOptions(
  intl: IntlShape,
  questionType?: string,
): FormQuestionOption[] {
  if (questionType === FormQuestionType.Checkbox) {
    return [];
  }
  const base = Date.now();
  return [
    {
      id: `opt_${base}_1`,
      label: intl.formatMessage({
        id: "settings.requestsBookings.preview.sampleOption",
      }),
    },
    {
      id: `opt_${base}_2`,
      label: intl.formatMessage({
        id: "settings.requestsBookings.preview.sampleOptionTwo",
      }),
    },
    {
      id: `opt_${base}_3`,
      label: intl.formatMessage({
        id: "settings.requestsBookings.preview.sampleOptionThree",
      }),
    },
  ];
}

export function isCheckboxInlineLayout(
  type: string,
  checkboxStackedOptions?: boolean,
  optionCount = 0,
): boolean {
  if (type !== FormQuestionType.Checkbox) return false;
  if (optionCount === 0) return true;
  return !checkboxStackedOptions;
}

export function optionsToSelectData(options: FormQuestionOption[]) {
  return options.map((o) => ({ value: o.id, text: o.label }));
}

export function formatSelectedOptionLabels(
  options: FormQuestionOption[],
  selectedIds: string[],
  allSelectedLabel?: string,
): string {
  if (
    options.length > 0 &&
    selectedIds.length === options.length &&
    options.every((o) => selectedIds.includes(o.id))
  ) {
    return allSelectedLabel ?? options.map((o) => o.label).join(", ");
  }
  const labels = selectedIds
    .map((id) => options.find((o) => o.id === id)?.label)
    .filter(Boolean) as string[];
  return labels.join(", ");
}
