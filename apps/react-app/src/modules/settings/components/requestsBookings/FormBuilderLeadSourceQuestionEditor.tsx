import { useEffect, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { SyncfusionSelect } from "@jadwalh-field/ui";
import { useGetLeadSources } from "@/services/client-service";
import type { LeadSourceApi } from "@/services/types";
import {
  getCustomLeadSources,
  isCustomLeadSourceItem,
} from "@/modules/clients/components/clientForm/utils/form";
import { CreateLeadSourcePopup } from "@/modules/clients/components/clientForm/popups/CreateLeadSourcePopup";
import type { FormQuestionOption } from "./form-builder-question-options";

const CREATE_LEAD_SOURCE_VALUE = "__create_lead_source__";

function leadSourceToOption(source: LeadSourceApi): FormQuestionOption {
  return { id: String(source.id), label: source.name, lead_source_id: source.id };
}

function getSystemLeadSources(sources: LeadSourceApi[]): LeadSourceApi[] {
  const customIds = new Set(getCustomLeadSources(sources).map((s) => s.id));
  return sources.filter((s) => !customIds.has(s.id));
}

export interface FormBuilderLeadSourceQuestionEditorProps {
  options: FormQuestionOption[];
  onOptionsChange: (options: FormQuestionOption[]) => void;
}

export function FormBuilderLeadSourceQuestionEditor({
  options,
  onOptionsChange,
}: FormBuilderLeadSourceQuestionEditorProps) {
  const intl = useIntl();
  const { data: leadSourcesData } = useGetLeadSources(true);
  const leadSources = useMemo(
    () => (Array.isArray(leadSourcesData) ? leadSourcesData : []),
    [leadSourcesData],
  );

  const [createOpen, setCreateOpen] = useState(false);
  const [addSelectKey, setAddSelectKey] = useState(0);

  const configuredIds = useMemo(
    () => new Set(options.map((o) => o.id)),
    [options],
  );

  const addableCustomSources = useMemo(() => {
    const custom = getCustomLeadSources(leadSources);
    return custom.filter((s) => !configuredIds.has(String(s.id)));
  }, [leadSources, configuredIds]);

  const selectOptions = useMemo(
    () => [
      ...addableCustomSources.map((item) => ({
        value: String(item.id),
        text: item.name,
      })),
      {
        value: CREATE_LEAD_SOURCE_VALUE,
        text: intl.formatMessage({ id: "addClient.createNewLeadSource" }),
      },
    ],
    [addableCustomSources, intl],
  );

  useEffect(() => {
    if (options.length > 0 || leadSources.length === 0) return;
    const system = getSystemLeadSources(leadSources).map(leadSourceToOption);
    if (system.length > 0) onOptionsChange(system);
  }, [leadSources, options.length, onOptionsChange]);
  const removeOption = (optionId: string) => {
    const source = leadSources.find((s) => String(s.id) === optionId);
    if (source && !isCustomLeadSourceItem(source)) return;
    onOptionsChange(options.filter((o) => o.id !== optionId));
  };

  const appendOption = (source: LeadSourceApi) => {
    const id = String(source.id);
    if (configuredIds.has(id)) return;
    onOptionsChange([...options, leadSourceToOption(source)]);
  };

  return (
    <div className="flex flex-col gap-3 w-full min-w-0">
      <ul className="flex flex-col gap-1.5 m-0 p-0 list-none">
        {options.map((opt) => {
          const source = leadSources.find((s) => String(s.id) === opt.id);
          const canRemove = source ? isCustomLeadSourceItem(source) : true;
          return (
            <li
              key={opt.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#374151]"
            >
              <span className="min-w-0 truncate">{opt.label}</span>
              {canRemove ? (
                <button
                  type="button"
                  onClick={() => removeOption(opt.id)}
                  className="shrink-0 text-xs font-medium text-red-600 hover:text-red-700 cursor-pointer bg-transparent border-0"
                >
                  {intl.formatMessage({
                    id: "settings.requestsBookings.removeOption",
                  })}
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>

      <div className="flex flex-col gap-1.5">
        <SyncfusionSelect
          key={addSelectKey}
          fullWidth
          placeholder={intl.formatMessage({
            id: "settings.requestsBookings.leadSourceAddOptionPlaceholder",
          })}
          dataSource={selectOptions}
          fields={{ value: "value", text: "text" }}
          change={(e: { value?: string }) => {
            const value = e.value ?? "";
            if (value === CREATE_LEAD_SOURCE_VALUE) {
              setCreateOpen(true);
            } else if (value) {
              const source = leadSources.find((s) => String(s.id) === value);
              if (source) appendOption(source);
            }
            setAddSelectKey((k) => k + 1);
          }}
        />
        <p className="text-xs text-[#6B7280] m-0 leading-relaxed">
          {intl.formatMessage({
            id: "settings.requestsBookings.leadSourceAddHint",
          })}
        </p>
      </div>

      <CreateLeadSourcePopup
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(source) => {
          appendOption(source);
        }}
      />
    </div>
  );
}
