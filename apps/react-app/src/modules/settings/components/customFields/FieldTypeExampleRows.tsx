import type { IntlShape } from "react-intl";
import { HiChevronDown, HiMiniCheck } from "react-icons/hi2";
import type { CustomFieldType } from "./types";

const miniBox =
  "inline-flex min-w-[2.25rem] items-center justify-center rounded border border-[#D1D5DB] bg-white px-1.5 py-0.5 text-center text-[11px] font-normal leading-tight text-[#111827]";
const pill =
  "inline-flex max-w-full items-center rounded-md bg-[#E5E7EB] px-2 py-0.5 text-xs font-normal text-[#111827]";

type Props = {
  fieldType: CustomFieldType;
  formatMessage: IntlShape["formatMessage"];
};

/**
 * Figma-style “Example:” line with inline pill / mini inputs (read-only preview).
 */
export function FieldTypeExample({ fieldType, formatMessage }: Props) {
  const lead = formatMessage({ id: "settings.customFields.ex.lead" });

  switch (fieldType) {
    case "text":
      return (
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-relaxed text-[#6B7280]">
          <span>{lead}</span>
          <span className="font-medium text-[#374151]">
            {formatMessage({ id: "settings.customFields.ex.textContext" })}
          </span>
          <span className={pill}>
            {formatMessage({ id: "settings.customFields.ex.textSample" })}
          </span>
        </p>
      );
    case "numeric":
      return (
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-relaxed text-[#6B7280]">
          <span>{lead}</span>
          <span className="font-medium text-[#374151]">
            {formatMessage({ id: "settings.customFields.ex.numericContext" })}
          </span>
          <span className={miniBox}>
            {formatMessage({ id: "settings.customFields.ex.numericValue" })}
          </span>
          <span className="text-[#6B7280]">
            {formatMessage({ id: "settings.customFields.ex.numericUnit" })}
          </span>
        </p>
      );
    case "boolean":
      return (
        <p className="flex flex-wrap items-center gap-2 text-xs leading-relaxed text-[#6B7280]">
          <span>{lead}</span>
          <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border border-[#111827] bg-[#111827]">
            <HiMiniCheck className="h-2.5 w-2.5 text-white" aria-hidden />
          </span>
          <span className="font-medium text-[#374151]">
            {formatMessage({ id: "settings.customFields.ex.booleanQuestion" })}
          </span>
        </p>
      );
    case "area":
      return (
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-relaxed text-[#6B7280]">
          <span>{lead}</span>
          <span className="font-medium text-[#374151]">
            {formatMessage({ id: "settings.customFields.ex.areaContext" })}
          </span>
          <span className={miniBox}>
            {formatMessage({ id: "settings.customFields.ex.areaA" })}
          </span>
          <span className="text-[#6B7280]">×</span>
          <span className={miniBox}>
            {formatMessage({ id: "settings.customFields.ex.areaB" })}
          </span>
          <span className="text-[#6B7280]">
            {formatMessage({ id: "settings.customFields.ex.areaUnit" })}
          </span>
        </p>
      );
    case "dropdown":
      return (
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-relaxed text-[#6B7280]">
          <span>{lead}</span>
          <span className="font-medium text-[#374151]">
            {formatMessage({ id: "settings.customFields.ex.dropdownContext" })}
          </span>
          <span className="inline-flex items-center gap-0.5 rounded border border-[#D1D5DB] bg-white px-1.5 py-0.5 text-[11px] text-[#111827]">
            {formatMessage({ id: "settings.customFields.ex.dropdownValue" })}
            <HiChevronDown className="h-3 w-3 shrink-0 text-[#6B7280]" aria-hidden />
          </span>
        </p>
      );
    default:
      return null;
  }
}
