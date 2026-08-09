import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useIntl } from "react-intl";
import { FiPlus, FiX } from "react-icons/fi";
import { getAnchoredDropdownStyle, useAnchoredDropdownPosition } from "@jadwalh-field/ui";
import { useGetLeadSources } from "@/services/client-service";
import type { LeadSourceApi } from "@/services/types";
import { getCustomLeadSources } from "@/modules/clients/components/clientForm/utils/form";
import { CreateLeadSourcePopup } from "@/modules/clients/components/clientForm/popups/CreateLeadSourcePopup";
import type { FormQuestionOption } from "./form-builder-question-options";

function leadSourceToOption(source: LeadSourceApi): FormQuestionOption {
  // Client-only row id — never the backend lead_source_id (that goes in lead_source_id).
  return {
    id: `new-ls-${source.id}`,
    label: source.name,
    lead_source_id: source.id,
  };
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
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const addMenuRef = useRef<HTMLDivElement>(null);
  const openedAtRef = useRef(0);

  const configuredLeadSourceIds = useMemo(() => {
    const ids = new Set<number>();
    for (const option of options) {
      if (option.lead_source_id != null && option.lead_source_id > 0) {
        ids.add(option.lead_source_id);
        continue;
      }
      // Legacy rows stored the lead source id in `id`.
      const legacyId = Number(option.id);
      if (Number.isFinite(legacyId) && legacyId > 0) ids.add(legacyId);
    }
    return ids;
  }, [options]);

  const addableLeadSources = useMemo(
    () => leadSources.filter((s) => !configuredLeadSourceIds.has(s.id)),
    [leadSources, configuredLeadSourceIds],
  );

  const isRTL = intl.locale === "ar";
  const menuRect = useAnchoredDropdownPosition({
    enabled: addMenuOpen,
    anchorRef: addButtonRef,
    panelRef: addMenuRef,
    deps: [addableLeadSources.length],
    preferredMaxHeight: 240,
    minHeight: 72,
    // Wider than the pill button — align to inline-start (right edge in Arabic).
    minWidth: 256,
    isRTL,
  });

  useEffect(() => {
    if (options.length > 0 || leadSources.length === 0) return;
    const system = getSystemLeadSources(leadSources).map(leadSourceToOption);
    if (system.length > 0) onOptionsChange(system);
  }, [leadSources, options.length, onOptionsChange]);

  useEffect(() => {
    if (!addMenuOpen) return;
    openedAtRef.current = Date.now();
    const onPointerDown = (event: MouseEvent) => {
      if (Date.now() - openedAtRef.current < 200) return;
      const target = event.target as Node;
      if (addButtonRef.current?.contains(target)) return;
      if (addMenuRef.current?.contains(target)) return;
      setAddMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown, true);
    return () => document.removeEventListener("mousedown", onPointerDown, true);
  }, [addMenuOpen]);

  const removeOption = (optionId: string) => {
    onOptionsChange(options.filter((o) => o.id !== optionId));
  };

  const updateOptionLabel = (optionId: string, label: string) => {
    onOptionsChange(
      options.map((o) => (o.id === optionId ? { ...o, label } : o)),
    );
  };

  const appendOption = (source: LeadSourceApi) => {
    if (configuredLeadSourceIds.has(source.id)) return;
    onOptionsChange([...options, leadSourceToOption(source)]);
    setAddMenuOpen(false);
  };

  const addMenu =
    addMenuOpen && menuRect
      ? createPortal(
          <div
            ref={addMenuRef}
            role="menu"
            className="overflow-y-auto rounded-lg border border-[#E5E7EB] bg-white py-1 shadow-lg"
            style={{
              ...getAnchoredDropdownStyle(menuRect),
              zIndex: 2147483000,
            }}
            onMouseDown={(event) => event.stopPropagation()}
            dir={isRTL ? "rtl" : "ltr"}
          >
            {addableLeadSources.map((source) => (
              <button
                key={source.id}
                type="button"
                role="menuitem"
                onClick={() => appendOption(source)}
                className="flex w-full items-center px-4 py-2 text-start text-sm text-gray-700 hover:bg-gray-50 cursor-pointer border-0 bg-transparent"
              >
                {source.name}
              </button>
            ))}
            {addableLeadSources.length > 0 ? (
              <div className="my-1 border-t border-gray-100" aria-hidden />
            ) : null}
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setAddMenuOpen(false);
                setCreateOpen(true);
              }}
              className="flex w-full items-center px-4 py-2 text-start text-sm text-[#2563EB] hover:bg-gray-50 cursor-pointer border-0 bg-transparent"
            >
              {intl.formatMessage({ id: "addClient.createNewLeadSource" })}
            </button>
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="flex w-full min-w-0 flex-col gap-2">
      {options.map((opt, index) => (
        <div key={opt.id} className="flex items-center gap-2">
          <span className="w-6 shrink-0 text-sm font-medium text-[#111827] tabular-nums">
            {index + 1}.
          </span>
          <input
            type="text"
            value={opt.label}
            onChange={(e) => updateOptionLabel(opt.id, e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-[#E5E7EB] bg-[#F3F4F6] px-3 py-2 text-sm text-[#6B7280] outline-none focus:border-[#4F46E5] focus:bg-white focus:text-[#111827]"
          />
          <button
            type="button"
            onClick={() => removeOption(opt.id)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border-0 bg-transparent text-red-500 hover:bg-red-50 cursor-pointer"
            aria-label={intl.formatMessage({
              id: "settings.requestsBookings.removeOption",
            })}
          >
            <FiX size={16} />
          </button>
        </div>
      ))}

      <div className="relative mt-1 w-fit">
        <button
          ref={addButtonRef}
          type="button"
          aria-expanded={addMenuOpen}
          aria-haspopup="menu"
          onClick={() => setAddMenuOpen((open) => !open)}
          className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#2563EB] hover:bg-[#F9FAFB] cursor-pointer"
        >
          {intl.formatMessage({ id: "settings.requestsBookings.addOption" })}
          <FiPlus size={14} aria-hidden />
        </button>
        {addMenu}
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
