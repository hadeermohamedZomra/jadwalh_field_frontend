import type { ReactNode } from "react";
import { useIntl } from "react-intl";
import { SyncfusionButton } from "@jadwalh-field/ui";
import { HiMiniTrash } from "react-icons/hi2";
import type { CustomField } from "./types";

export interface ModuleCustomFieldsCardProps {
  title: string;
  descriptionLine: string;
  icon: ReactNode;
  fields: CustomField[];
  onAddField: () => void;
  onRemoveField: (fieldId: string) => void;
}

export function ModuleCustomFieldsCard({
  title,
  descriptionLine,
  icon,
  fields,
  onAddField,
  onRemoveField,
}: ModuleCustomFieldsCardProps) {
  const { formatMessage } = useIntl();
  const isEmpty = fields.length === 0;

  return (
    <div className="flex flex-col rounded-lg border-[0.5px] border-[#3C3C434A] bg-white p-1">
      <div className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] px-4 py-3">
        <h3 className="text-base font-semibold text-[#111827]">{title}</h3>
        <SyncfusionButton
          type="button"
          variant="secondary"
          onClick={onAddField}
          className="shrink-0 !px-2.5 !py-1.5 !text-sm font-medium"
        >
          {formatMessage({ id: "settings.customFields.addField" })}
        </SyncfusionButton>
      </div>

      {isEmpty ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-10 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#F3F4F6] text-[#9CA3AF]">
            {icon}
          </div>
          <p className="text-base font-semibold text-[#111827]">
            {formatMessage({ id: "settings.customFields.emptyTitle" })}
          </p>
          <p className="max-w-sm text-sm text-[#6B7280]">{descriptionLine}</p>
          <button
            type="button"
            onClick={onAddField}
            className="text-sm font-medium text-emerald-600 hover:underline"
          >
            {formatMessage({ id: "settings.customFields.addField" })}
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-[#E5E7EB]">
          {fields.map((f) => (
            <li
              key={f.id}
              className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg border-[0.5px] border-[#3C3C434A] bg-[#F9FAFB]"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[#111827]">
                  {f.name}
                </p>
                <p className="text-xs text-[#6B7280]">
                  {formatMessage({
                    id: `settings.customFields.fieldType.${f.fieldType}`,
                  })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onRemoveField(f.id)}
                className="shrink-0 rounded p-1.5 text-[#6B7280] hover:bg-red-50 hover:text-red-600"
                title={formatMessage({ id: "settings.customFields.remove" })}
                aria-label={formatMessage({
                  id: "settings.customFields.remove",
                })}
              >
                <HiMiniTrash className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
