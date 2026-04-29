import { useIntl } from "react-intl";
import { FiMoreHorizontal, FiPlus } from "react-icons/fi";
import { RxDragHandleDots2 } from "react-icons/rx";
import { DropdownMenu } from "@jadwalh-field/ui";
import type { CustomField } from "./types";
import { getCustomFieldDefaultLabel } from "./getCustomFieldDefaultLabel";

export interface ModuleCustomFieldsCardProps {
  title: string;
  descriptionLine: string;
  fields: CustomField[];
  onAddField: () => void;
  onRemoveField: (fieldId: string) => void;
}

export function ModuleCustomFieldsCard({
  title,
  descriptionLine,
  fields,
  onAddField,
  onRemoveField,
}: ModuleCustomFieldsCardProps) {
  const { formatMessage, locale } = useIntl();
  const isRTL = locale === "ar";
  const isEmpty = fields.length === 0;

  return (
    <div className="flex flex-col overflow-hidden rounded-lg border-[0.5px] border-[#3C3C434A] bg-white">
      <div className="border-b border-[#3C3C434A] bg-[#F9FAFB] px-4 py-3">
        <h3 className="text-lg font-medium leading-[28px] text-[#111827]">{title}</h3>
      </div>

      <div className="flex flex-1 flex-col gap-2 bg-white p-4">
        {isEmpty ? (
          <p className="text-xs leading-[18px] text-[#374151]">
            {descriptionLine}
          </p>
        ) : (
          <ul className="flex list-none flex-col gap-2">
            {fields.map((f) => {
              const defaultLine = getCustomFieldDefaultLabel(f, formatMessage);
              return (
                <li
                  key={f.id}
                  className="flex min-h-[48px] min-w-0 items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2.5 sm:gap-3"
                >
                  <span
                    className="shrink-0 cursor-grab select-none text-[#9CA3AF] active:cursor-grabbing"
                    aria-hidden
                    title={formatMessage({ id: "settings.customFields.reorder" })}
                  >
                    <RxDragHandleDots2 className="h-5 w-5" aria-hidden />
                  </span>
                  <div className="flex min-w-0 flex-1 items-center justify-between gap-3">
                    <p className="min-w-0 shrink truncate text-sm font-semibold text-[#111827] sm:text-[15px]">
                      {f.name}
                    </p>
                    <p className="shrink-0 min-w-0 break-words text-end text-sm text-[#6B7280] sm:max-w-[55%] sm:truncate">
                      {defaultLine}
                    </p>
                  </div>
                  <DropdownMenu
                    width={160}
                    isRTL={isRTL}
                    trigger={
                      <button
                        type="button"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-[#6B7280] transition hover:bg-[#F3F4F6] hover:text-[#111827]"
                        aria-label={formatMessage({ id: "settings.customFields.rowActions" })}
                      >
                        <FiMoreHorizontal className="h-5 w-5" />
                      </button>
                    }
                  >
                    {(close) => (
                      <div className="py-1">
                        <button
                          type="button"
                          onClick={() => {
                            onRemoveField(f.id);
                            close();
                          }}
                          className="w-full cursor-pointer px-4 py-2 text-start text-sm text-red-600 hover:bg-red-50"
                        >
                          {formatMessage({ id: "settings.customFields.remove" })}
                        </button>
                      </div>
                    )}
                  </DropdownMenu>
                </li>
              );
            })}
          </ul>
        )}

        <div className="bg-white">
          <button
            type="button"
            onClick={onAddField}
            className="inline-flex w-full min-w-0 items-center justify-center gap-1 rounded-md border border-[#D1D5DB] bg-white px-3 py-[6px] text-sm font-medium text-[#374151] transition hover:border-[#9CA3AF] hover:bg-[#F9FAFB] sm:inline-flex sm:w-auto"
          >
            <div className="flex items-center gap-2">

            <FiPlus className="h-4 w-4 text-[#0D2B46]" />
            <span className="text-sm font-medium text-[#374151]">{formatMessage({ id: "settings.customFields.addFieldWithPlus" })}</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
