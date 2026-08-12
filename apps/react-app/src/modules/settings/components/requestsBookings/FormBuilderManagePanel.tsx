import type { ReactNode } from "react";

import { useIntl } from "react-intl";

import { FiPlus, FiLayout } from "react-icons/fi";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";

import {
  FORM_BUILDER_CUSTOM_ITEMS,
  FORM_BUILDER_STANDARDIZED_ITEMS,
  getFormBuilderActionItems,
} from "./form-builder-catalog";

import { FormBuilderPaletteItemRow } from "./FormBuilderPaletteItemRow";

import { ADD_SECTION_DRAG_ID } from "./form-builder-dnd";

import type { FormBuilderAddQuestionPayload } from "./form-builder-dnd";

import {
  FormBuilderSettingsTab,
} from "./FormBuilderSettingsTab";
import type { FormBuilderSettingsValues } from "./form-builder-settings";

export type { FormBuilderAddQuestionPayload };

type ManagePanelTab = "addQuestions" | "settings";

interface FormBuilderManagePanelProps {
  usedStandardizedTypes: Set<string>;
  disabledActionTypes: Set<string>;
  onAddSection: () => void;
  onAddQuestion: (payload: FormBuilderAddQuestionPayload) => void;
  settings: FormBuilderSettingsValues;
  onSettingsChange: (patch: Partial<FormBuilderSettingsValues>) => void;
  isBookingForm: boolean;
  isAssessmentForm: boolean;
  hasBookingQuestion: boolean;
  onSetAsDefault: () => void;
  setDefaultPending?: boolean;
  onEditServiceArea: () => void;
  formUuid?: string | null;
  publicUrl?: string | null;
  formId: number;
  activeTab: ManagePanelTab;
  onActiveTabChange: (tab: ManagePanelTab) => void;
  className?: string;
}

export function FormBuilderManagePanel({
  usedStandardizedTypes,
  disabledActionTypes,
  onAddSection,
  onAddQuestion,
  settings,
  onSettingsChange,
  isBookingForm,
  isAssessmentForm,
  hasBookingQuestion,
  onSetAsDefault,
  setDefaultPending,
  onEditServiceArea,
  formUuid,
  publicUrl,
  formId,
  activeTab,
  onActiveTabChange,
  className,
}: FormBuilderManagePanelProps) {
  const intl = useIntl();

  const tabClass = (tab: ManagePanelTab) =>
    `flex-1 pb-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
      activeTab === tab
        ? "border-[#15803D] text-[#15803D]"
        : "border-transparent text-[#6B7280] hover:text-[#111827]"
    }`;

  return (
    <aside
      className={`flex w-full max-h-[42vh] shrink-0 flex-col overflow-hidden border-t border-[#E5E7EB] bg-white lg:max-h-none lg:w-[360px] lg:border-t-0 lg:border-s ${className ?? ""}`}
    >
      <div className="shrink-0 border-b border-[#E5E7EB] px-4 pt-4 pb-0">
        <h2 className="mb-3 text-base font-semibold text-[#111827]">
          {intl.formatMessage({
            id: "settings.requestsBookings.manageFormTitle",
          })}
        </h2>

        <div className="flex min-w-0 gap-2 sm:gap-4">
          <button
            type="button"
            className={`${tabClass("addQuestions")} min-w-0 truncate`}
            onClick={() => onActiveTabChange("addQuestions")}
          >
            {intl.formatMessage({
              id: "settings.requestsBookings.manageFormTabAddQuestions",
            })}
          </button>

          <button
            type="button"
            className={`${tabClass("settings")} min-w-0 truncate`}
            onClick={() => onActiveTabChange("settings")}
          >
            {intl.formatMessage({
              id: "settings.requestsBookings.manageFormTabSettings",
            })}
          </button>
        </div>
      </div>

      {activeTab === "addQuestions" ? (
        <div className="flex-1 overflow-y-auto px-4 py-4">
          <PaletteSection
            title={intl.formatMessage({
              id: "settings.requestsBookings.layoutOptionsTitle",
            })}
          >
            <AddSectionButton onClick={onAddSection} />
          </PaletteSection>

          <PaletteSection
            title={intl.formatMessage({
              id: "settings.requestsBookings.customQuestionsTitle",
            })}
            hint={intl.formatMessage({
              id: "settings.requestsBookings.customQuestionsHint",
            })}
          >
            <CustomQuestionsPalette onAddQuestion={onAddQuestion} />
          </PaletteSection>

          <PaletteSection
            title={intl.formatMessage({
              id: "settings.requestsBookings.standardizedQuestionsTitle",
            })}
            hint={intl.formatMessage({
              id: "settings.requestsBookings.standardizedQuestionsHint",
            })}
          >
            <ul className="flex flex-col gap-0.5">
              {FORM_BUILDER_STANDARDIZED_ITEMS.map((item) => (
                <FormBuilderPaletteItemRow
                  key={`${item.category}-${item.type}`}
                  item={item}
                  disabled={usedStandardizedTypes.has(item.type)}
                  onClickAdd={onAddQuestion}
                />
              ))}
            </ul>
          </PaletteSection>

          <PaletteSection
            title={intl.formatMessage({
              id: "settings.requestsBookings.actionQuestionsTitle",
            })}
            hint={intl.formatMessage({
              id: "settings.requestsBookings.actionQuestionsHint",
            })}
          >
            <ActionQuestionsPalette
              disabledActionTypes={disabledActionTypes}
              onAddQuestion={onAddQuestion}
            />
          </PaletteSection>
        </div>
      ) : (
        <FormBuilderSettingsTab
          values={settings}
          onChange={onSettingsChange}
          isBookingForm={isBookingForm}
          isAssessmentForm={isAssessmentForm}
          hasBookingQuestion={hasBookingQuestion}
          onSetAsDefault={onSetAsDefault}
          setDefaultPending={setDefaultPending}
          onEditServiceArea={onEditServiceArea}
          formUuid={formUuid}
          publicUrl={publicUrl}
          formId={formId}
        />
      )}
    </aside>
  );
}

function PaletteSection({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="mb-6 last:mb-0">
      <h3 className="text-sm font-semibold text-[#111827] mb-1">{title}</h3>

      {hint ? (
        <p className="text-xs text-[#6B7280] mb-2 leading-relaxed">{hint}</p>
      ) : null}

      {children}
    </section>
  );
}

function ActionQuestionsPalette({
  disabledActionTypes,
  onAddQuestion,
}: {
  disabledActionTypes: Set<string>;
  onAddQuestion: (payload: FormBuilderAddQuestionPayload) => void;
}) {
  const intl = useIntl();
  const items = getFormBuilderActionItems();
  if (items.length === 0) {
    return (
      <p className="text-xs text-[#9CA3AF] m-0">
        {intl.formatMessage({
          id: "settings.requestsBookings.actionQuestionsEmpty",
        })}
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-0.5">
      {items.map((item) => (
        <FormBuilderPaletteItemRow
          key={`${item.category}-${item.type}`}
          item={item}
          disabled={disabledActionTypes.has(item.type)}
          onClickAdd={onAddQuestion}
        />
      ))}
    </ul>
  );
}

/** All custom question types; each can be added repeatedly via click or drag. */
function CustomQuestionsPalette({
  onAddQuestion,
}: {
  onAddQuestion: (payload: FormBuilderAddQuestionPayload) => void;
}) {
  return (
    <ul className="flex flex-col gap-0.5">
      {FORM_BUILDER_CUSTOM_ITEMS.map((item) => (
        <FormBuilderPaletteItemRow
          key={`${item.category}-${item.type}`}
          item={item}
          onClickAdd={onAddQuestion}
        />
      ))}
    </ul>
  );
}

function AddSectionButton({ onClick }: { onClick: () => void }) {
  const intl = useIntl();
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: ADD_SECTION_DRAG_ID,
      data: { type: "add-section" },
    });

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={isDragging ? "opacity-40" : undefined}
    >
      <button
        type="button"
        onClick={onClick}
        className="flex w-full items-center gap-3 rounded-lg border border-[#E5E7EB] px-3 py-2.5 text-sm font-medium text-[#374151] hover:border-[#15803D] hover:bg-[#F9FAFB] cursor-grab active:cursor-grabbing transition-colors text-start touch-none"
        {...listeners}
        {...attributes}
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280]">
          <FiLayout size={16} />
        </span>
        <span className="flex items-center gap-1.5">
          <FiPlus size={14} className="text-[#15803D]" />
          {intl.formatMessage({ id: "settings.requestsBookings.addSection" })}
        </span>
      </button>
    </div>
  );
}

