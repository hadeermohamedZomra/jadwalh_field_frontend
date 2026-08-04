import { useState, useRef, useEffect, Fragment } from "react";
import { useDndContext, useDroppable } from "@dnd-kit/core";
import { useSortable, SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useIntl } from "react-intl";
import { FiPlus, FiTrash2, FiMenu, FiEdit3, FiX, FiMoreHorizontal, FiArrowUp, FiArrowDown } from "react-icons/fi";
import { DropdownMenu } from "@jadwalh-field/ui";
import {
  ADD_SECTION_DRAG_ID,
  FORM_CANVAS_DROP_ID,
  sectionDropId,
  sectionSortId,
  questionSortId,
  sectionGapId,
  questionGapId,
  parsePaletteDragId,
  parseQuestionSortId,
  parseSectionSortId,
} from "./form-builder-dnd";
import {
  FormBuilderCanvasQuestionBlock,
  FormBuilderLayoutToolbar,
  FormBuilderSelectionHandles,
  type FormBuilderCanvasQuestion,
  type QuestionFocusMode,
} from "./FormBuilderCanvasQuestionBlock";
import type { FormQuestionOption } from "./form-builder-question-options";
import type { FormConfirmationMessageConfig } from "./form-builder-confirmation";
import {
  FormQuestionType,
  normalizeFormQuestionType,
} from "./form-question-type-enum";
import { FormBuilderConfirmationCanvasBlock } from "./FormBuilderConfirmationCanvasBlock";
import type { ProductServiceItem } from "@/modules/requests/components/types";
import type { FormBuilderBookableUser } from "./FormBuilderActionQuestionEditor";

export type SectionFocusMode = "none" | "in" | "out";

export type { FormBuilderCanvasQuestion };

export interface FormBuilderCanvasSection {
  id: string;
  key?: string;
  sectionType?: string;
  title: string;
  isDeletable: boolean;
  questions: FormBuilderCanvasQuestion[];
}

interface FormBuilderCanvasProps {
  formTitle: string;
  viewMode: "desktop" | "mobile";
  sections: FormBuilderCanvasSection[];
  sectionSortIds: string[];
  questionSortIdsBySection: Record<string, string[]>;
  onDeleteSection: (sectionId: string) => void;
  onUpdateSectionTitle: (sectionId: string, title: string) => void;
  onMoveSection: (sectionId: string, direction: -1 | 1) => void;
  onDeleteQuestion: (sectionId: string, questionId: string) => void;
  onAddSection: (afterIndex: number) => void;
  focusedQuestion: { sectionId: string; questionId: string; mode: "in" | "out" } | null;
  focusedSection: { sectionId: string; mode: "in" | "out" } | null;
  onSectionFocusIn: (sectionId: string) => void;
  onSectionFocusOut: (sectionId: string) => void;
  onSectionTitleCommit: (sectionId: string) => void;
  onQuestionFocusIn: (sectionId: string, questionId: string) => void;
  onQuestionFocusOut: (sectionId: string, questionId: string) => void;
  onToggleQuestionRequired: (sectionId: string, questionId: string, required: boolean) => void;
  onUpdateQuestionTitle: (sectionId: string, questionId: string, title: string) => void;
  onUpdateQuestionOptionLabel: (
    sectionId: string,
    questionId: string,
    optionId: string,
    label: string,
  ) => void;
  onRemoveQuestionOption: (
    sectionId: string,
    questionId: string,
    optionId: string,
  ) => void;
  onAddQuestionOption: (sectionId: string, questionId: string) => void;
  onProductsChange: (
    sectionId: string,
    questionId: string,
    products: ProductServiceItem[],
  ) => void;
  onBookableUsersChange: (
    sectionId: string,
    questionId: string,
    users: FormBuilderBookableUser[],
  ) => void;
  canDeleteQuestion: (sectionId: string, questionId: string) => boolean;
  onLeadSourceOptionsChange: (
    sectionId: string,
    questionId: string,
    options: FormQuestionOption[],
  ) => void;
  onCanvasBackgroundClick: () => void;
  pendingSectionTitleEditId?: string | null;
  onPendingSectionTitleEditConsumed?: () => void;
  confirmationMessage: FormConfirmationMessageConfig;
  onConfirmationMessageChange: (
    patch: Partial<FormConfirmationMessageConfig>,
  ) => void;
}

const DROP_PLACEHOLDER_BASE =
  "rounded-lg border border-dashed py-8 px-4 text-center text-sm transition-colors";

function DropPlaceholder({ label }: { label: string }) {
  return (
    <div
      className={`${DROP_PLACEHOLDER_BASE} border-[#475569] bg-[#E8E6E3] text-[#475569]`}
    >
      {label}
    </div>
  );
}

function useSectionDragActive() {
  const { active } = useDndContext();
  if (!active) return false;
  if (String(active.id) === ADD_SECTION_DRAG_ID) return true;
  return parseSectionSortId(active.id) != null;
}

function useQuestionDragActive() {
  const { active } = useDndContext();
  if (!active) return false;
  if (parsePaletteDragId(active.id)) return true;
  return parseQuestionSortId(active.id) != null;
}

export function FormBuilderCanvas({
  formTitle,
  viewMode,
  sections,
  sectionSortIds,
  questionSortIdsBySection,
  onDeleteSection,
  onUpdateSectionTitle,
  onMoveSection,
  onDeleteQuestion,
  onAddSection,
  focusedQuestion,
  focusedSection,
  onSectionFocusIn,
  onSectionFocusOut,
  onSectionTitleCommit,
  onQuestionFocusIn,
  onQuestionFocusOut,
  onToggleQuestionRequired,
  onUpdateQuestionTitle,
  onUpdateQuestionOptionLabel,
  onRemoveQuestionOption,
  onAddQuestionOption,
  onProductsChange,
  onBookableUsersChange,
  canDeleteQuestion,
  onLeadSourceOptionsChange,
  onCanvasBackgroundClick,
  pendingSectionTitleEditId = null,
  onPendingSectionTitleEditConsumed,
  confirmationMessage,
  onConfirmationMessageChange,
}: FormBuilderCanvasProps) {
  const intl = useIntl();
  const { setNodeRef, isOver } = useDroppable({ id: FORM_CANVAS_DROP_ID });
  const sectionDragActive = useSectionDragActive();
  const questionDragActive = useQuestionDragActive();

  const showSectionList = sections.length > 0;

  return (
    <div
      ref={setNodeRef}
      className={`bg-white rounded-lg border p-4 sm:p-6 transition-all ${
        viewMode === "mobile"
          ? "max-w-[375px] mx-auto w-full"
          : "w-full"
      } ${
        isOver ? "border-[#15803D] ring-2 ring-[#15803D]/20" : "border-[#E5E7EB]"
      }`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCanvasBackgroundClick();
      }}
    >
      <h3
        className="text-lg font-medium text-[#111827] mb-4"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onCanvasBackgroundClick();
        }}
      >
        {formTitle}
      </h3>
      {!showSectionList ? (
        <div className="py-1">
          {sectionDragActive ? (
            <SectionGapDropZone index={0} onAdd={() => onAddSection(0)} />
          ) : questionDragActive ? (
            isOver ? (
              <DropPlaceholder
                label={intl.formatMessage({
                  id: "settings.requestsBookings.dragDropQuestionsPlaceholder",
                })}
              />
            ) : (
              <div className="h-3 w-full" aria-hidden />
            )
          ) : (
            <div
              className={`${DROP_PLACEHOLDER_BASE} ${
                isOver
                  ? "border-[#475569] bg-[#E8E6E3] text-[#475569]"
                  : "border-[#E5E7EB] text-[#9CA3AF]"
              }`}
            >
              {intl.formatMessage({ id: "settings.requestsBookings.dropQuestionsHint" })}
            </div>
          )}
        </div>
      ) : (
        <SortableContext items={sectionSortIds} strategy={verticalListSortingStrategy}>
          <div className="flex flex-col gap-0">
            {sections.map((section, sectionIndex) => (
              <Fragment key={section.id}>
                <SectionGapDropZone
                  index={sectionIndex}
                  onAdd={() => onAddSection(sectionIndex)}
                />
                <SortableSection
                  section={section}
                  sectionIndex={sectionIndex}
                  sectionCount={sections.length}
                  questionSortIds={questionSortIdsBySection[section.id] ?? []}
                  onDeleteSection={onDeleteSection}
                  onUpdateSectionTitle={onUpdateSectionTitle}
                  onMoveSection={onMoveSection}
                  onDeleteQuestion={onDeleteQuestion}
                  focusedQuestion={focusedQuestion}
                  onQuestionFocusIn={onQuestionFocusIn}
                  onQuestionFocusOut={onQuestionFocusOut}
                  onToggleQuestionRequired={onToggleQuestionRequired}
                  onUpdateQuestionTitle={onUpdateQuestionTitle}
                  onUpdateQuestionOptionLabel={onUpdateQuestionOptionLabel}
                  onRemoveQuestionOption={onRemoveQuestionOption}
                  onAddQuestionOption={onAddQuestionOption}
                  onProductsChange={onProductsChange}
                  onBookableUsersChange={onBookableUsersChange}
                  canDeleteQuestion={canDeleteQuestion}
                  onLeadSourceOptionsChange={onLeadSourceOptionsChange}
                  onCanvasBackgroundClick={onCanvasBackgroundClick}
                  focusedSection={focusedSection}
                  onSectionFocusIn={onSectionFocusIn}
                  onSectionFocusOut={onSectionFocusOut}
                  onSectionTitleCommit={onSectionTitleCommit}
                  startEditingTitle={pendingSectionTitleEditId === section.id}
                  onStartEditingTitleConsumed={onPendingSectionTitleEditConsumed}
                />
              </Fragment>
            ))}
            <SectionGapDropZone
              index={sections.length}
              onAdd={() => onAddSection(sections.length)}
            />
          </div>
        </SortableContext>
      )}
      <FormBuilderConfirmationCanvasBlock
        config={confirmationMessage}
        onChange={onConfirmationMessageChange}
      />
    </div>
  );
}

function SectionGapDropZone({
  index,
  onAdd,
}: {
  index: number;
  onAdd: () => void;
}) {
  const intl = useIntl();
  const sectionDragActive = useSectionDragActive();
  const { setNodeRef, isOver } = useDroppable({ id: sectionGapId(index) });
  const [hovered, setHovered] = useState(false);

  if (sectionDragActive) {
    return (
      <div
        ref={setNodeRef}
        className={isOver ? "py-1.5" : "py-0.5 flex items-center min-h-[12px]"}
      >
        {isOver ? (
          <DropPlaceholder
            label={intl.formatMessage({
              id: "settings.requestsBookings.dragDropSectionsPlaceholder",
            })}
          />
        ) : (
          <div className="w-full h-px bg-transparent" aria-hidden />
        )}
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      className="relative flex items-center"
      style={{ height: hovered ? "48px" : "8px" }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {hovered ? (
        <button
          type="button"
          onClick={onAdd}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[#15803D] bg-[#F0FDF4] py-2.5 text-sm font-medium text-[#15803D] hover:bg-[#DCFCE7] transition-colors cursor-pointer"
        >
          <FiPlus size={16} />
          <span>{intl.formatMessage({ id: "settings.requestsBookings.addSectionBetween" })}</span>
        </button>
      ) : (
        <div className="w-full h-px bg-[#E5E7EB]" />
      )}
    </div>
  );
}

function QuestionGapDropZone({
  sectionId,
  index,
}: {
  sectionId: string;
  index: number;
}) {
  const intl = useIntl();
  const questionDragActive = useQuestionDragActive();
  const { setNodeRef, isOver } = useDroppable({
    id: questionGapId(sectionId, index),
  });

  if (!questionDragActive) return null;

  return (
    <div
      ref={setNodeRef}
      className={isOver ? "py-1.5" : "py-0.5 flex items-center min-h-[12px]"}
    >
      {isOver ? (
        <DropPlaceholder
          label={intl.formatMessage({
            id: "settings.requestsBookings.dragDropQuestionsPlaceholder",
          })}
        />
      ) : (
        <div className="w-full h-px bg-transparent" aria-hidden />
      )}
    </div>
  );
}

function SectionActionsMenu({
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
}: {
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  const intl = useIntl();
  if (!canMoveUp && !canMoveDown) return null;

  return (
    <DropdownMenu
      width={200}
      trigger={
        <button
          type="button"
          className="shrink-0 flex h-7 w-7 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#E5E7EB] cursor-pointer bg-transparent border-0"
          aria-label={intl.formatMessage({
            id: "settings.requestsBookings.sectionActions",
          })}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <FiMoreHorizontal size={16} />
        </button>
      }
    >
      {(close) => (
        <div className="py-1">
          {canMoveUp ? (
            <button
              type="button"
              onClick={() => {
                close();
                onMoveUp();
              }}
              className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm text-gray-700 hover:bg-gray-50 cursor-pointer border-0 bg-transparent"
            >
              <FiArrowUp size={14} className="shrink-0 text-gray-500" />
              {intl.formatMessage({ id: "settings.requestsBookings.moveSectionUp" })}
            </button>
          ) : null}
          {canMoveDown ? (
            <button
              type="button"
              onClick={() => {
                close();
                onMoveDown();
              }}
              className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm text-gray-700 hover:bg-gray-50 cursor-pointer border-0 bg-transparent"
            >
              <FiArrowDown size={14} className="shrink-0 text-gray-500" />
              {intl.formatMessage({ id: "settings.requestsBookings.moveSectionDown" })}
            </button>
          ) : null}
        </div>
      )}
    </DropdownMenu>
  );
}

function SortableSection({
  section,
  sectionIndex,
  sectionCount,
  questionSortIds,
  onDeleteSection,
  onUpdateSectionTitle,
  onMoveSection,
  onDeleteQuestion,
  focusedQuestion,
  focusedSection,
  onSectionFocusIn,
  onSectionFocusOut,
  onSectionTitleCommit,
  onQuestionFocusIn,
  onQuestionFocusOut,
  onToggleQuestionRequired,
  onUpdateQuestionTitle,
  onUpdateQuestionOptionLabel,
  onRemoveQuestionOption,
  onAddQuestionOption,
  onProductsChange,
  onBookableUsersChange,
  canDeleteQuestion,
  onLeadSourceOptionsChange,
  onCanvasBackgroundClick,
  startEditingTitle,
  onStartEditingTitleConsumed,
}: {
  section: FormBuilderCanvasSection;
  sectionIndex: number;
  sectionCount: number;
  questionSortIds: string[];
  onDeleteSection: (sectionId: string) => void;
  onUpdateSectionTitle: (sectionId: string, title: string) => void;
  onMoveSection: (sectionId: string, direction: -1 | 1) => void;
  onDeleteQuestion: (sectionId: string, questionId: string) => void;
  focusedQuestion: { sectionId: string; questionId: string; mode: "in" | "out" } | null;
  focusedSection: { sectionId: string; mode: "in" | "out" } | null;
  onSectionFocusIn: (sectionId: string) => void;
  onSectionFocusOut: (sectionId: string) => void;
  onSectionTitleCommit: (sectionId: string) => void;
  onQuestionFocusIn: (sectionId: string, questionId: string) => void;
  onQuestionFocusOut: (sectionId: string, questionId: string) => void;
  onToggleQuestionRequired: (sectionId: string, questionId: string, required: boolean) => void;
  onUpdateQuestionTitle: (sectionId: string, questionId: string, title: string) => void;
  onUpdateQuestionOptionLabel: (
    sectionId: string,
    questionId: string,
    optionId: string,
    label: string,
  ) => void;
  onRemoveQuestionOption: (
    sectionId: string,
    questionId: string,
    optionId: string,
  ) => void;
  onAddQuestionOption: (sectionId: string, questionId: string) => void;
  onProductsChange: (
    sectionId: string,
    questionId: string,
    products: ProductServiceItem[],
  ) => void;
  onBookableUsersChange: (
    sectionId: string,
    questionId: string,
    users: FormBuilderBookableUser[],
  ) => void;
  canDeleteQuestion: (sectionId: string, questionId: string) => boolean;
  onLeadSourceOptionsChange: (
    sectionId: string,
    questionId: string,
    options: FormQuestionOption[],
  ) => void;
  onCanvasBackgroundClick: () => void;
  startEditingTitle?: boolean;
  onStartEditingTitleConsumed?: () => void;
}) {
  const intl = useIntl();
  const questionDragActive = useQuestionDragActive();
  const sectionFocusMode: SectionFocusMode =
    focusedSection?.sectionId === section.id ? focusedSection.mode : "none";
  const [editingTitle, setEditingTitle] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [titleDraft, setTitleDraft] = useState(section.title);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: sectionSortId(section.id) });

  const {
    setNodeRef: setDropRef,
    isOver: isDropOver,
  } = useDroppable({ id: sectionDropId(section.id) });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  useEffect(() => {
    if (!editingTitle) {
      setTitleDraft(section.title);
    }
  }, [section.title, editingTitle]);

  useEffect(() => {
    if (!startEditingTitle) return;
    setTitleDraft(section.title);
    setEditingTitle(true);
    onStartEditingTitleConsumed?.();
  }, [startEditingTitle, section.title, onStartEditingTitleConsumed]);

  useEffect(() => {
    if (editingTitle && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingTitle]);

  const commitTitle = () => {
    setEditingTitle(false);
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== section.title) {
      onUpdateSectionTitle(section.id, trimmed);
    } else {
      setTitleDraft(section.title);
    }
    onSectionTitleCommit(section.id);
  };

  const beginEditingTitle = () => {
    onSectionFocusIn(section.id);
    setTitleDraft(section.title);
    setEditingTitle(true);
  };

  const emptySectionPlaceholder =
    questionDragActive && isDropOver ? (
      <DropPlaceholder
        label={intl.formatMessage({
          id: "settings.requestsBookings.dragDropQuestionsPlaceholder",
        })}
      />
    ) : (
      <p className="text-xs py-3 text-center rounded-md border border-dashed border-[#E5E7EB] text-[#9CA3AF]">
        {intl.formatMessage({ id: "settings.requestsBookings.sectionEmptyHint" })}
      </p>
    );

  const canMoveSectionUp = sectionIndex > 0;
  const canMoveSectionDown = sectionIndex < sectionCount - 1;

  const renderQuestionRow = (question: FormBuilderCanvasQuestion) => (
    <SortableQuestionRow
      sectionId={section.id}
      question={question}
      focusMode={
        focusedQuestion?.sectionId === section.id &&
        focusedQuestion.questionId === question.id
          ? focusedQuestion.mode
          : "none"
      }
      onFocusIn={() => onQuestionFocusIn(section.id, question.id)}
      onFocusOut={() => onQuestionFocusOut(section.id, question.id)}
      onDelete={() => onDeleteQuestion(section.id, question.id)}
      onToggleRequired={(required) =>
        onToggleQuestionRequired(section.id, question.id, required)
      }
      onQuestionTitleChange={(title) =>
        onUpdateQuestionTitle(section.id, question.id, title)
      }
      onOptionLabelChange={(optionId, label) =>
        onUpdateQuestionOptionLabel(section.id, question.id, optionId, label)
      }
      onRemoveOption={(optionId) =>
        onRemoveQuestionOption(section.id, question.id, optionId)
      }
      onAddOption={() => onAddQuestionOption(section.id, question.id)}
      onProductsChange={(products) =>
        onProductsChange(section.id, question.id, products)
      }
      onBookableUsersChange={(users) =>
        onBookableUsersChange(section.id, question.id, users)
      }
      canDelete={canDeleteQuestion(section.id, question.id)}
      onLeadSourceOptionsChange={(options) =>
        onLeadSourceOptionsChange(section.id, question.id, options)
      }
    />
  );

  const sectionCard = (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-lg border bg-white transition-colors ${
        isDragging
          ? "border-[#15803D] shadow-md opacity-60"
          : sectionFocusMode === "in"
            ? "border-2 border-[#4F46E5] shadow-sm"
            : sectionFocusMode === "out"
              ? "border-2 border-[#4F46E5]"
              : "border-[#E5E7EB]"
      }`}
    >
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-[#E5E7EB] bg-[#F9FAFB] rounded-t-lg">
        <button
          type="button"
          className="shrink-0 flex items-center cursor-grab active:cursor-grabbing touch-none bg-transparent border-0 p-0 text-[#9CA3AF] hover:text-[#6B7280]"
          aria-label={intl.formatMessage({
            id: "settings.requestsBookings.reorderSection",
          })}
          {...listeners}
          {...attributes}
        >
          <FiMenu size={16} />
        </button>

        {editingTitle ? (
          <input
            ref={inputRef}
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitTitle();
              if (e.key === "Escape") {
                setTitleDraft(section.title);
                setEditingTitle(false);
              }
            }}
            aria-label={intl.formatMessage({
              id: "settings.requestsBookings.renameSection",
            })}
            className="min-w-0 flex-1 text-sm font-semibold text-[#111827] bg-white border border-[#E5E7EB] rounded px-2 py-0.5 outline-none focus:border-[#4F46E5]"
          />
        ) : (
          <button
            type="button"
            onClick={beginEditingTitle}
            className="min-w-0 flex-1 truncate text-start text-sm font-semibold text-[#111827] py-0.5 bg-transparent border-0 cursor-text hover:text-[#4F46E5]"
            title={intl.formatMessage({ id: "settings.requestsBookings.renameSection" })}
          >
            {section.title}
          </button>
        )}

        <button
          type="button"
          onClick={beginEditingTitle}
          className="shrink-0 text-[#9CA3AF] hover:text-[#6B7280] cursor-pointer bg-transparent border-0 p-0"
          title={intl.formatMessage({ id: "settings.requestsBookings.renameSection" })}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <FiEdit3 size={14} />
        </button>

        <SectionActionsMenu
          canMoveUp={canMoveSectionUp}
          canMoveDown={canMoveSectionDown}
          onMoveUp={() => onMoveSection(section.id, -1)}
          onMoveDown={() => onMoveSection(section.id, 1)}
        />

        <button
          type="button"
          onClick={() => onDeleteSection(section.id)}
          disabled={!section.isDeletable}
          className={`text-[#9CA3AF] ${
            section.isDeletable
              ? "hover:text-red-500 cursor-pointer"
              : "cursor-not-allowed opacity-40"
          }`}
          title={intl.formatMessage({ id: "settings.requestsBookings.deleteSection" })}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <FiTrash2 size={14} />
        </button>

        {sectionFocusMode === "in" ? (
          <button
            type="button"
            onClick={() => onSectionFocusOut(section.id)}
            className="shrink-0 flex h-7 w-7 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#E5E7EB] cursor-pointer bg-transparent border-0"
            aria-label={intl.formatMessage({
              id: "settings.requestsBookings.dismissField",
            })}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <FiX size={16} />
          </button>
        ) : null}
      </div>

      <div
        ref={setDropRef}
        className={`p-3 flex flex-col gap-0 rounded-b-lg transition-all ${
          section.questions.length === 0 ? "min-h-[72px]" : ""
        }`}
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onCanvasBackgroundClick();
        }}
      >
        {section.questions.length === 0 ? (
          emptySectionPlaceholder
        ) : (
          <SortableContext items={questionSortIds} strategy={verticalListSortingStrategy}>
            <div className="flex flex-col gap-0">
              {section.questions.map((q, qIndex) => {
                const questionType = normalizeFormQuestionType(q.type);
                const nextQuestion = section.questions[qIndex + 1];
                const nextQuestionType = nextQuestion
                  ? normalizeFormQuestionType(nextQuestion.type)
                  : null;
                const isFirstNameLastNamePair =
                  questionType === FormQuestionType.FirstName &&
                  nextQuestionType === FormQuestionType.LastName;
                const isLastNameInPair =
                  questionType === FormQuestionType.LastName &&
                  qIndex > 0 &&
                  normalizeFormQuestionType(section.questions[qIndex - 1].type) ===
                    FormQuestionType.FirstName;

                if (isFirstNameLastNamePair && nextQuestion) {
                  return (
                    <Fragment key={`${q.id}-${nextQuestion.id}`}>
                      <QuestionGapDropZone
                        sectionId={section.id}
                        index={qIndex}
                      />
                      <div className="grid grid-cols-1 gap-3 min-w-0 w-full md:grid-cols-2">
                        {renderQuestionRow(q)}
                        {renderQuestionRow(nextQuestion)}
                      </div>
                    </Fragment>
                  );
                }

                if (isLastNameInPair) {
                  return null;
                }

                return (
                  <Fragment key={q.id}>
                    <QuestionGapDropZone sectionId={section.id} index={qIndex} />
                    {renderQuestionRow(q)}
                  </Fragment>
                );
              })}
              <QuestionGapDropZone
                sectionId={section.id}
                index={section.questions.length}
              />
            </div>
          </SortableContext>
        )}
      </div>
    </div>
  );

  if (sectionFocusMode === "out") {
    return (
      <div className="relative py-2">
        <div
          role="button"
          tabIndex={0}
          onClick={() => onSectionFocusIn(section.id)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onSectionFocusIn(section.id);
            }
          }}
          className="relative cursor-pointer"
        >
          <FormBuilderSelectionHandles />
          {sectionCard}
        </div>
        <FormBuilderLayoutToolbar />
      </div>
    );
  }

  return <div className="py-2">{sectionCard}</div>;
}

function SortableQuestionRow({
  sectionId,
  question,
  focusMode,
  onFocusIn,
  onFocusOut,
  onDelete,
  onToggleRequired,
  onQuestionTitleChange,
  onOptionLabelChange,
  onRemoveOption,
  onAddOption,
  onProductsChange,
  onBookableUsersChange,
  canDelete,
  onLeadSourceOptionsChange,
}: {
  sectionId: string;
  question: FormBuilderCanvasQuestion;
  focusMode: QuestionFocusMode;
  onFocusIn: () => void;
  onFocusOut: () => void;
  onDelete: () => void;
  onToggleRequired: (required: boolean) => void;
  onQuestionTitleChange: (title: string) => void;
  onOptionLabelChange: (optionId: string, label: string) => void;
  onRemoveOption: (optionId: string) => void;
  onAddOption: () => void;
  onProductsChange: (products: ProductServiceItem[]) => void;
  onBookableUsersChange: (users: FormBuilderBookableUser[]) => void;
  canDelete: boolean;
  onLeadSourceOptionsChange: (options: FormQuestionOption[]) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: questionSortId(sectionId, question.id) });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={isDragging ? "opacity-40" : undefined}
      onMouseDown={(e) => e.stopPropagation()}
    >
      <FormBuilderCanvasQuestionBlock
        question={question}
        focusMode={focusMode}
        required={question.required}
        onFocusIn={onFocusIn}
        onDismiss={onFocusOut}
        onDelete={onDelete}
        onToggleRequired={onToggleRequired}
        onQuestionTitleChange={onQuestionTitleChange}
        onOptionLabelChange={onOptionLabelChange}
        onRemoveOption={onRemoveOption}
        onAddOption={onAddOption}
        onProductsChange={onProductsChange}
        onBookableUsersChange={onBookableUsersChange}
        canDelete={canDelete}
        onLeadSourceOptionsChange={onLeadSourceOptionsChange}
        sortableListeners={listeners}
        sortableAttributes={attributes}
      />
    </div>
  );
}
