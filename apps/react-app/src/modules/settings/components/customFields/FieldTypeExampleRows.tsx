import type { IntlShape } from "react-intl";
import { HiChevronDown } from "react-icons/hi2";
import { FaCheck } from "react-icons/fa6";

import type { CustomFieldType } from "./types";
import { IoMdClose } from "react-icons/io";

const miniBox =
  "inline-flex min-w-[40px] min-h-[18px] items-center justify-center pt-0.5 rounded-sm border border-[#D6D6D6] bg-[#E5E7EB] px-1.5  text-center text-[10px] font-normal leading-[14px] text-[#374151]";
const pill =
  "inline-flex max-w-full items-center rounded-sm border-[#D6D6D6] pt-0.5 text-[#374151] bg-[#E5E7EB] px-2  text-[10px] font-normal text-[#111827]";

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
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-relaxed text-[#374151]">
          <span className="text-xs text-[#374151]">{lead}</span>
          <span className="text-xs text-[#374151]">
            {formatMessage({ id: "settings.customFields.ex.textContext" })}
          </span>
          <span className={pill}>
            {formatMessage({ id: "settings.customFields.ex.textSample" })}
          </span>
        </p>
      );
    case "number":
      return (
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-relaxed text-[#6B7280]">
          <span className="text-xs text-[#374151]">{lead}</span>
          <span className="text-xs text-[#374151]">
            {formatMessage({ id: "settings.customFields.ex.numericContext" })}
          </span>
          <span className={miniBox}>
            {formatMessage({ id: "settings.customFields.ex.numericValue" })}
          </span>
          <span className="text-xs text-[#374151]">
            {formatMessage({ id: "settings.customFields.ex.numericUnit" })}
          </span>
        </p>
      );
    case "boolean":
      return (
        <p className="flex flex-wrap items-center gap-2 text-xs leading-relaxed text-[#6B7280]">
          <span className="text-xs text-[#374151]">{lead}</span>
          <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border border-[#6B7280] bg-[#6B7280]">
            <FaCheck  className="h-2.5 w-2.5 text-white" aria-hidden />
          </span>
          <span className="text-xs text-[#374151]">
            {formatMessage({ id: "settings.customFields.ex.booleanQuestion" })}
          </span>
        </p>
      );
    case "area":
      return (
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-relaxed text-[#6B7280]">
          <span className="text-xs text-[#374151]">{lead}</span>
          <span className="text-xs text-[#374151]">
            {formatMessage({ id: "settings.customFields.ex.areaContext" })}
          </span>
          <span className={miniBox}>
            {formatMessage({ id: "settings.customFields.ex.areaA" })}
          </span>
          <IoMdClose className="h-2.5 w-2.5 text-xs text-[#374151]" aria-hidden />
          <span className={miniBox}>
            {formatMessage({ id: "settings.customFields.ex.areaB" })}
          </span>
          <span className="text-xs text-[#374151]">
            {formatMessage({ id: "settings.customFields.ex.areaUnit" })}
          </span>
        </p>
      );
    case "dropdown":
      return (
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-relaxed text-[#6B7280]">
          <span className="text-xs text-[#374151]">{lead}</span>
          <span className="text-xs text-[#374151]">
            {formatMessage({ id: "settings.customFields.ex.dropdownContext" })}
          </span>
          <span className="inline-flex w-[112px] h-[18px] items-center justify-between rounded-sm border border-[#D6D6D6] text-[#374151] bg-[#E5E7EB] px-1.5 py-0.5 text-[10px] font-normal leading-[14px]">
            {formatMessage({ id: "settings.customFields.ex.dropdownValue" })}
            <HiChevronDown className="h-3 w-3 shrink-0 text-xs text-[#6B7280]" aria-hidden />
          </span> 
        </p>
      );
    default:
      return null;
  }
}
