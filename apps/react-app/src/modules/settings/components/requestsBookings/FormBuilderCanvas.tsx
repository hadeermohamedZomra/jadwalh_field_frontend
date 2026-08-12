import { useState, useRef, useEffect, Fragment, type ReactNode } from "react";
import { useDndContext, useDroppable } from "@dnd-kit/core";
import {
  useSortable,
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useIntl } from "react-intl";
import {
  FiPlus,
  FiTrash2,
  FiMoreHorizontal,
  FiArrowUp,
  FiArrowDown,
} from "react-icons/fi";
import { RxDragHandleDots2 } from "react-icons/rx";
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
  isQuestionDropLockedSection,
  isBookingPaletteDragId,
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
import { isBookingActionType } from "./form-builder-catalog";
import { FormBuilderConfirmationCanvasBlock } from "./FormBuilderConfirmationCanvasBlock";
import { QuestionTitleHeading } from "./FormBuilderQuestionChrome";
import { FormBuilderQuestionPreview } from "./FormBuilderQuestionPreview";
import type { ProductServiceItem } from "@/modules/requests/components/types";
import type { FormBuilderBookableUser } from "./form-builder-action-question-shared";

export type SectionFocusMode = "none" | "in" | "out";

export type { FormBuilderCanvasQuestion };

export interface FormBuilderCanvasSection {
  id: string;
  key?: string;
  sectionType?: string;
  title: string;
  isDeletable: boolean;
  questions: FormBuilderCanvasQuestion[];
  errors?: string[];
}

interface FormBuilderCanvasProps {
  viewMode: "desktop" | "mobile";
  sections: FormBuilderCanvasSection[];
  questionSortIdsBySection: Record<string, string[]>;
  onDeleteSection: (sectionId: string) => void;
  onUpdateSectionTitle: (sectionId: string, title: string) => void;
  onMoveSection: (sectionId: string, direction: -1 | 1) => void;
  onDeleteQuestion: (sectionId: string, questionId: string) => void;
  onAddSection: (afterIndex: number) => void;
  focusedQuestion: {
    sectionId: string;
    questionId: string;
    mode: "in" | "out";
  } | null;
  focusedSection: { sectionId: string; mode: "in" | "out" } | null;
  onSectionFocusIn: (sectionId: string) => void;
  onSectionTitleCommit: (sectionId: string) => void;
  onQuestionFocusIn: (sectionId: string, questionId: string) => void;
  onToggleQuestionRequired: (
    sectionId: string,
    questionId: string,
    required: boolean,
  ) => void;
  onUpdateQuestionTitle: (
    sectionId: string,
    questionId: string,
    title: string,
  ) => void;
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
  onQuestionSettingsChange: (
    sectionId: string,
    questionId: string,
    settings: unknown,
  ) => void;
  canDeleteQuestion: (sectionId: string, questionId: string) => boolean;
  onLeadSourceOptionsChange: (
    sectionId: string,
    questionId: string,
    options: FormQuestionOption[],
  ) => void;
  onCanvasBackgroundClick: () => void;
  shouldSuppressCanvasBackgroundClick?: () => boolean;
  pendingSectionTitleEditId?: string | null;
  onPendingSectionTitleEditConsumed?: () => void;
  pendingQuestionTitleSelect?: { questionId: string; token: number } | null;
  onPendingQuestionTitleSelectConsumed?: () => void;
  confirmationMessage: FormConfirmationMessageConfig;
  onConfirmationMessageChange: (
    patch: Partial<FormConfirmationMessageConfig>,
  ) => void;
  confirmationErrors?: string[];
}

const DROP_PLACEHOLDER_BASE =
  "w-full rounded-lg border border-dashed py-6 px-4 text-center text-sm pointer-events-none shadow-sm";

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
  if (isBookingPaletteDragId(active.id)) return true;
  return parseSectionSortId(active.id) != null;
}

function useQuestionDragActive() {
  const { active } = useDndContext();
  if (!active) return false;
  const palette = parsePaletteDragId(active.id);
  // Job / assessment create a booking section — use section gaps, not question gaps.
  if (palette) return !isBookingActionType(palette.type);
  return parseQuestionSortId(active.id) != null;
}

function useBookingPaletteDragActive() {
  const { active } = useDndContext();
  return active != null && isBookingPaletteDragId(active.id);
}

export function FormBuilderCanvas({
  viewMode,
  sections,
  questionSortIdsBySection,
  onDeleteSection,
  onUpdateSectionTitle,
  onMoveSection,
  onDeleteQuestion,
  onAddSection,
  focusedQuestion,
  focusedSection,
  onSectionFocusIn,
  onSectionTitleCommit,
  onQuestionFocusIn,
  onToggleQuestionRequired,
  onUpdateQuestionTitle,
  onUpdateQuestionOptionLabel,
  onRemoveQuestionOption,
  onAddQuestionOption,
  onProductsChange,
  onBookableUsersChange,
  onQuestionSettingsChange,
  canDeleteQuestion,
  onLeadSourceOptionsChange,
  onCanvasBackgroundClick,
  shouldSuppressCanvasBackgroundClick,
  pendingSectionTitleEditId = null,
  onPendingSectionTitleEditConsumed,
  pendingQuestionTitleSelect = null,
  onPendingQuestionTitleSelectConsumed,
  confirmationMessage,
  onConfirmationMessageChange,
  confirmationErrors = [],
}: FormBuilderCanvasProps) {
  const intl = useIntl();
  const { setNodeRef, isOver } = useDroppable({ id: FORM_CANVAS_DROP_ID });
  const sectionDragActive = useSectionDragActive();
  const questionDragActive = useQuestionDragActive();

  const showSectionList = sections.length > 0;

  return (
    <div
      ref={setNodeRef}
      className={`@container min-w-0 rounded-lg border p-4 transition-all md:p-8 ${
        viewMode === "mobile" ? "mx-auto w-full max-w-[375px]" : "w-full"
      } ${
        isOver
          ? "border-[#15803D] ring-2 ring-[#15803D]/20"
          : "border-[#E5E7EB]"
      }`}
      onMouseDown={(e) => {
        if (shouldSuppressCanvasBackgroundClick?.()) return;
        if (e.target === e.currentTarget) onCanvasBackgroundClick();
      }}
    >
      {!showSectionList ? (
        <div className="py-1">
          {sectionDragActive ? (
            <SectionGapDropZone
              index={0}
              sectionCount={0}
              onAdd={() => onAddSection(0)}
            />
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
              {intl.formatMessage({
                id: "settings.requestsBookings.dropQuestionsHint",
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-0">
          <SectionGapDropZone
            index={0}
            sectionCount={sections.length}
            onAdd={() => onAddSection(0)}
          />
          <SortableContext
            items={sections.map((s) => sectionSortId(s.id))}
            strategy={verticalListSortingStrategy}
          >
            {sections.map((section, sectionIndex) => (
              <Fragment key={section.id}>
                <SortableSection
                  section={section}
                  sectionIndex={sectionIndex}
                  sectionCount={sections.length}
                  questionSortIds={questionSortIdsBySection[section.id] ?? []}
                  errors={section.errors}
                  onDeleteSection={onDeleteSection}
                  onUpdateSectionTitle={onUpdateSectionTitle}
                  onMoveSection={onMoveSection}
                  onDeleteQuestion={onDeleteQuestion}
                  focusedQuestion={focusedQuestion}
                  onQuestionFocusIn={onQuestionFocusIn}
                  onToggleQuestionRequired={onToggleQuestionRequired}
                  onUpdateQuestionTitle={onUpdateQuestionTitle}
                  onUpdateQuestionOptionLabel={onUpdateQuestionOptionLabel}
                  onRemoveQuestionOption={onRemoveQuestionOption}
                  onAddQuestionOption={onAddQuestionOption}
                  onProductsChange={onProductsChange}
                  onBookableUsersChange={onBookableUsersChange}
                  onQuestionSettingsChange={onQuestionSettingsChange}
                  canDeleteQuestion={canDeleteQuestion}
                  onLeadSourceOptionsChange={onLeadSourceOptionsChange}
                  onCanvasBackgroundClick={onCanvasBackgroundClick}
                  shouldSuppressCanvasBackgroundClick={
                    shouldSuppressCanvasBackgroundClick
                  }
                  focusedSection={focusedSection}
                  onSectionFocusIn={onSectionFocusIn}
                  onSectionTitleCommit={onSectionTitleCommit}
                  startEditingTitle={pendingSectionTitleEditId === section.id}
                  onStartEditingTitleConsumed={
                    onPendingSectionTitleEditConsumed
                  }
                  pendingQuestionTitleSelect={pendingQuestionTitleSelect}
                  onPendingQuestionTitleSelectConsumed={
                    onPendingQuestionTitleSelectConsumed
                  }
                />
                <SectionGapDropZone
                  index={sectionIndex + 1}
                  sectionCount={sections.length}
                  onAdd={() => onAddSection(sectionIndex + 1)}
                />
              </Fragment>
            ))}
          </SortableContext>
        </div>
      )}
      <FormBuilderConfirmationCanvasBlock
        config={confirmationMessage}
        onChange={onConfirmationMessageChange}
        errors={confirmationErrors}
      />
    </div>
  );
}

function SectionGapDropZone({
  index,
  sectionCount,
  onAdd,
}: {
  index: number;
  /** Total sections on the canvas; booking palette may only drop at the end. */
  sectionCount: number;
  onAdd: () => void;
}) {
  const intl = useIntl();
  const sectionDragActive = useSectionDragActive();
  const bookingPaletteDragActive = useBookingPaletteDragActive();
  // Booking sections stay last — only the trailing gap is a valid target.
  const dropDisabled = bookingPaletteDragActive && index !== sectionCount;
  const { over } = useDndContext();
  const { setNodeRef, isOver } = useDroppable({
    id: sectionGapId(index),
    disabled: dropDisabled,
  });
  const [hovered, setHovered] = useState(false);
  const gapId = sectionGapId(index);
  const showPlaceholder =
    sectionDragActive &&
    !dropDisabled &&
    (isOver || (over != null && String(over.id) === gapId));

  return (
    <div
      ref={setNodeRef}
      className={
        sectionDragActive
          ? "relative w-full min-h-[14px] py-1"
          : "relative flex h-12 items-center"
      }
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {sectionDragActive ? (
        showPlaceholder ? (
          <div className="relative z-20 w-full">
            <DropPlaceholder
              label={intl.formatMessage({
                id: "settings.requestsBookings.dragDropSectionsPlaceholder",
              })}
            />
          </div>
        ) : (
          <div className="h-px w-full bg-transparent" aria-hidden />
        )
      ) : hovered ? (
        <button
          type="button"
          onClick={onAdd}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[#15803D] bg-[#F0FDF4] py-2.5 text-sm font-medium text-[#15803D] hover:bg-[#DCFCE7] transition-colors cursor-pointer"
        >
          <FiPlus size={16} />
          <span>
            {intl.formatMessage({
              id: "settings.requestsBookings.addSectionBetween",
            })}
          </span>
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
  disabled = false,
  /** Expand hit area (empty sections) so the gap is easy to target while dragging. */
  expanded = false,
  /** Force active placeholder (e.g. empty section body is the drop target). */
  forceActive = false,
}: {
  sectionId: string;
  index: number;
  disabled?: boolean;
  expanded?: boolean;
  forceActive?: boolean;
}) {
  const intl = useIntl();
  const questionDragActive = useQuestionDragActive();
  const { over } = useDndContext();
  const gapId = questionGapId(sectionId, index);
  const { setNodeRef, isOver } = useDroppable({
    id: gapId,
    disabled,
  });
  const showPlaceholder =
    !disabled &&
    questionDragActive &&
    (forceActive ||
      isOver ||
      (over != null && String(over.id) === gapId));

  if (disabled) {
    return null;
  }

  if (!questionDragActive) {
    return <div ref={setNodeRef} className="h-0 w-full overflow-hidden" />;
  }

  return (
    <div
      ref={setNodeRef}
      className={`relative w-full ${
        expanded
          ? "min-h-[72px] py-2"
          : index === 0
            ? "min-h-[20px] py-1.5"
            : "min-h-[12px] py-1"
      }`}
    >
      {showPlaceholder ? (
        <div className="relative z-20 w-full">
          <DropPlaceholder
            label={intl.formatMessage({
              id: "settings.requestsBookings.dragDropQuestionsPlaceholder",
            })}
          />
        </div>
      ) : expanded ? (
        <div
          className={`${DROP_PLACEHOLDER_BASE} min-h-[56px] border-[#E5E7EB] text-[#9CA3AF]`}
        >
          {intl.formatMessage({
            id: "settings.requestsBookings.dropQuestionsHint",
          })}
        </div>
      ) : (
        <div className="h-px w-full bg-transparent" aria-hidden />
      )}
    </div>
  );
}

function SectionActionsMenu({
  canMoveUp,
  canMoveDown,
  canDelete,
  onMoveUp,
  onMoveDown,
  onDelete,
}: {
  canMoveUp: boolean;
  canMoveDown: boolean;
  canDelete: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
}) {
  const intl = useIntl();
  const hasMoveActions = canMoveUp || canMoveDown;

  return (
    <div
      className="shrink-0"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <DropdownMenu
        width={200}
        isRTL={intl.locale === "ar"}
        trigger={
          <button
            type="button"
            className="shrink-0 flex h-7 w-7 items-center justify-center rounded-md border-0 bg-transparent text-[#6B7280] hover:bg-[#E5E7EB] cursor-pointer"
            aria-label={intl.formatMessage({
              id: "settings.requestsBookings.sectionActions",
            })}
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
                {intl.formatMessage({
                  id: "settings.requestsBookings.moveSectionUp",
                })}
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
                {intl.formatMessage({
                  id: "settings.requestsBookings.moveSectionDown",
                })}
              </button>
            ) : null}
            {hasMoveActions && canDelete ? (
              <div className="my-1 border-t border-gray-100" aria-hidden />
            ) : null}
            {canDelete ? (
              <button
                type="button"
                onClick={() => {
                  close();
                  onDelete();
                }}
                className="flex w-full items-center gap-2 px-4 py-2 text-start text-sm text-red-600 hover:bg-gray-50 cursor-pointer border-0 bg-transparent"
              >
                <FiTrash2 size={14} className="shrink-0" />
                {intl.formatMessage({
                  id: "settings.requestsBookings.deleteSection",
                })}
              </button>
            ) : null}
          </div>
        )}
      </DropdownMenu>
    </div>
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
  onSectionTitleCommit,
  onQuestionFocusIn,
  onToggleQuestionRequired,
  onUpdateQuestionTitle,
  onUpdateQuestionOptionLabel,
  onRemoveQuestionOption,
  onAddQuestionOption,
  onProductsChange,
  onBookableUsersChange,
  onQuestionSettingsChange,
  canDeleteQuestion,
  onLeadSourceOptionsChange,
  onCanvasBackgroundClick,
  shouldSuppressCanvasBackgroundClick,
  startEditingTitle,
  onStartEditingTitleConsumed,
  pendingQuestionTitleSelect = null,
  onPendingQuestionTitleSelectConsumed,
  errors = [],
}: {
  section: FormBuilderCanvasSection;
  sectionIndex: number;
  sectionCount: number;
  questionSortIds: string[];
  errors?: string[];
  onDeleteSection: (sectionId: string) => void;
  onUpdateSectionTitle: (sectionId: string, title: string) => void;
  onMoveSection: (sectionId: string, direction: -1 | 1) => void;
  onDeleteQuestion: (sectionId: string, questionId: string) => void;
  focusedQuestion: {
    sectionId: string;
    questionId: string;
    mode: "in" | "out";
  } | null;
  focusedSection: { sectionId: string; mode: "in" | "out" } | null;
  onSectionFocusIn: (sectionId: string) => void;
  onSectionTitleCommit: (sectionId: string) => void;
  onQuestionFocusIn: (sectionId: string, questionId: string) => void;
  onToggleQuestionRequired: (
    sectionId: string,
    questionId: string,
    required: boolean,
  ) => void;
  onUpdateQuestionTitle: (
    sectionId: string,
    questionId: string,
    title: string,
  ) => void;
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
  onQuestionSettingsChange: (
    sectionId: string,
    questionId: string,
    settings: unknown,
  ) => void;
  canDeleteQuestion: (sectionId: string, questionId: string) => boolean;
  onLeadSourceOptionsChange: (
    sectionId: string,
    questionId: string,
    options: FormQuestionOption[],
  ) => void;
  onCanvasBackgroundClick: () => void;
  shouldSuppressCanvasBackgroundClick?: () => boolean;
  startEditingTitle?: boolean;
  onStartEditingTitleConsumed?: () => void;
  pendingQuestionTitleSelect?: { questionId: string; token: number } | null;
  onPendingQuestionTitleSelectConsumed?: () => void;
}) {
  const intl = useIntl();
  const questionDragActive = useQuestionDragActive();
  const sectionDragActive = useSectionDragActive();
  const isBookingSection = section.sectionType === "booking";
  const acceptsQuestionDrops = !isQuestionDropLockedSection(section);
  const sectionFocusMode: SectionFocusMode =
    focusedSection?.sectionId === section.id ? focusedSection.mode : "none";
  const [editingTitle, setEditingTitle] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [titleDraft, setTitleDraft] = useState(section.title);

  const { setNodeRef: setDropRef, isOver: isDropOver } = useDroppable({
    id: sectionDropId(section.id),
    // Only empty unlocked sections accept whole-section drops; otherwise gaps own targeting.
    disabled:
      !acceptsQuestionDrops ||
      sectionDragActive ||
      section.questions.length > 0,
  });

  const {
    attributes: sectionAttributes,
    listeners: sectionListeners,
    setNodeRef: setSectionSortableRef,
    transform: sectionTransform,
    transition: sectionTransition,
    isDragging: isSectionDragging,
  } = useSortable({
    id: sectionSortId(section.id),
    data: { type: "section" },
    disabled: isBookingSection,
    animateLayoutChanges: () => false,
  });

  const sectionDragHandle = isBookingSection ? null : (
    <button
      type="button"
      className="absolute left-1/2 -top-3 z-10 flex h-6 w-10 -translate-x-1/2 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#6B7280] shadow-sm cursor-grab active:cursor-grabbing touch-none opacity-100 transition-opacity lg:opacity-0 lg:group-hover/section:opacity-100 hover:bg-[#F9FAFB] focus-visible:opacity-100"
      aria-label={intl.formatMessage({
        id: "settings.requestsBookings.reorderSection",
      })}
      {...(sectionListeners ?? {})}
      {...(sectionAttributes ?? {})}
    >
      <RxDragHandleDots2 size={16} />
    </button>
  );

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

  const emptySectionBody =
    !acceptsQuestionDrops ? (
      <p className="text-xs py-3 text-center rounded-md border border-dashed border-[#E5E7EB] text-[#9CA3AF]">
        {intl.formatMessage({
          id: "settings.requestsBookings.sectionEmptyHint",
        })}
      </p>
    ) : questionDragActive ? (
      <QuestionGapDropZone
        sectionId={section.id}
        index={0}
        expanded
        forceActive={isDropOver}
      />
    ) : (
      <p className="text-xs py-3 text-center rounded-md border border-dashed border-[#E5E7EB] text-[#9CA3AF]">
        {intl.formatMessage({
          id: "settings.requestsBookings.sectionEmptyHint",
        })}
      </p>
    );

  const canMoveSectionUp = !isBookingSection && sectionIndex > 0;
  const canMoveSectionDown =
    !isBookingSection && sectionIndex < sectionCount - 1;

  const renderQuestionRow = (question: FormBuilderCanvasQuestion) => (
    <SortableQuestionRow
      sectionId={section.id}
      question={question}
      focusMode={
        question.isEditing
          ? "in"
          : focusedQuestion?.sectionId === section.id &&
              focusedQuestion.questionId === question.id
            ? focusedQuestion.mode
            : "none"
      }
      onFocusIn={() => onQuestionFocusIn(section.id, question.id)}
      onDelete={() => onDeleteQuestion(section.id, question.id)}
      onToggleRequired={(required) =>
        onToggleQuestionRequired(section.id, question.id, required)
      }
      onQuestionTitleChange={(title) =>
        onUpdateQuestionTitle(section.id, question.id, title)
      }
      autoSelectTitle={
        question.isEditing ||
        pendingQuestionTitleSelect?.questionId === question.id
      }
      autoSelectTitleToken={pendingQuestionTitleSelect?.token ?? 0}
      onAutoSelectTitleConsumed={onPendingQuestionTitleSelectConsumed}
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
      onQuestionSettingsChange={(settings) =>
        onQuestionSettingsChange(section.id, question.id, settings)
      }
      canDelete={canDeleteQuestion(section.id, question.id)}
      onLeadSourceOptionsChange={(options) =>
        onLeadSourceOptionsChange(section.id, question.id, options)
      }
    />
  );

  const sectionCard = (
    <div
      className={`rounded-lg border bg-white transition-colors ${
        sectionFocusMode === "in"
          ? "border-2 border-[#4F46E5] shadow-sm"
          : sectionFocusMode === "out"
            ? "border-2 border-[#4F46E5]"
            : "border-[#E5E7EB]"
      }`}
    >
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-[#E5E7EB] bg-[#F9FAFB] rounded-t-lg">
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
            title={intl.formatMessage({
              id: "settings.requestsBookings.renameSection",
            })}
          >
            {section.title}
          </button>
        )}

        <SectionActionsMenu
          canMoveUp={canMoveSectionUp}
          canMoveDown={canMoveSectionDown}
          canDelete={section.isDeletable}
          onMoveUp={() => onMoveSection(section.id, -1)}
          onMoveDown={() => onMoveSection(section.id, 1)}
          onDelete={() => onDeleteSection(section.id)}
        />
      </div>

      <div
        ref={setDropRef}
        className={`p-3 flex flex-col gap-0 rounded-b-lg transition-all ${
          section.questions.length === 0 ? "min-h-[96px]" : ""
        }`}
        onMouseDown={(e) => {
          if (shouldSuppressCanvasBackgroundClick?.()) return;
          if (e.target === e.currentTarget) onCanvasBackgroundClick();
        }}
      >
        {section.questions.length === 0 ? (
          emptySectionBody
        ) : (
          <SortableContext
            items={questionSortIds}
            strategy={verticalListSortingStrategy}
          >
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
                  normalizeFormQuestionType(
                    section.questions[qIndex - 1].type,
                  ) === FormQuestionType.FirstName;

                if (isFirstNameLastNamePair && nextQuestion) {
                  const pairFocusMode: QuestionFocusMode =
                    q.isEditing || nextQuestion.isEditing
                      ? "in"
                      : focusedQuestion?.sectionId === section.id &&
                          (focusedQuestion.questionId === q.id ||
                            focusedQuestion.questionId === nextQuestion.id)
                        ? focusedQuestion.mode
                        : "none";
                  return (
                    <Fragment key={`${q.id}-${nextQuestion.id}`}>
                      <QuestionGapDropZone
                        sectionId={section.id}
                        index={qIndex}
                        disabled={!acceptsQuestionDrops}
                      />
                      <SortablePairRow
                        sectionId={section.id}
                        first={q}
                        last={nextQuestion}
                        focusMode={pairFocusMode}
                        canDeleteFirst={canDeleteQuestion(section.id, q.id)}
                        canDeleteLast={canDeleteQuestion(
                          section.id,
                          nextQuestion.id,
                        )}
                        onFocusIn={() => onQuestionFocusIn(section.id, q.id)}
                        onDeleteFirst={() => onDeleteQuestion(section.id, q.id)}
                        onDeleteLast={() =>
                          onDeleteQuestion(section.id, nextQuestion.id)
                        }
                        onQuestionTitleChangeFirst={(title) =>
                          onUpdateQuestionTitle(section.id, q.id, title)
                        }
                        onQuestionTitleChangeLast={(title) =>
                          onUpdateQuestionTitle(
                            section.id,
                            nextQuestion.id,
                            title,
                          )
                        }
                      />
                    </Fragment>
                  );
                }

                if (isLastNameInPair) {
                  return null;
                }

                return (
                  <Fragment key={q.id}>
                    <QuestionGapDropZone
                      sectionId={section.id}
                      index={qIndex}
                      disabled={!acceptsQuestionDrops}
                    />
                    {renderQuestionRow(q)}
                  </Fragment>
                );
              })}
              <QuestionGapDropZone
                sectionId={section.id}
                index={section.questions.length}
                disabled={!acceptsQuestionDrops}
              />
            </div>
          </SortableContext>
        )}
      </div>
      {errors.length > 0 && (
        <ul className="mt-1 mb-0 mx-3 list-none p-0 flex flex-col gap-1">
          {errors.map((message, index) => (
            <li key={index} className="text-xs text-red-600 leading-relaxed">
              {message}
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  if (sectionFocusMode === "out") {
    return (
      <div
        ref={setSectionSortableRef}
        style={{
          // Keep source in place; DragOverlay follows the pointer.
          transform: isSectionDragging
            ? undefined
            : CSS.Translate.toString(sectionTransform),
          transition: isSectionDragging ? undefined : sectionTransition,
        }}
        className={`group/section relative py-2 ${isSectionDragging ? "opacity-25" : ""}`}
      >
        {sectionDragHandle}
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

  return (
    <div
      ref={setSectionSortableRef}
      style={{
        transform: isSectionDragging
          ? undefined
          : CSS.Translate.toString(sectionTransform),
        transition: isSectionDragging ? undefined : sectionTransition,
      }}
      className={`relative py-2 ${isSectionDragging ? "opacity-25" : ""}`}
    >
      <div className="group/section relative">
        {sectionDragHandle}
        {sectionCard}
      </div>
    </div>
  );
}

function SortableQuestionRow({
  sectionId,
  question,
  focusMode,
  onFocusIn,
  onDelete,
  onToggleRequired,
  onQuestionTitleChange,
  onOptionLabelChange,
  onRemoveOption,
  onAddOption,
  onProductsChange,
  onBookableUsersChange,
  onQuestionSettingsChange,
  canDelete,
  onLeadSourceOptionsChange,
  autoSelectTitle = false,
  autoSelectTitleToken = 0,
  onAutoSelectTitleConsumed,
}: {
  sectionId: string;
  question: FormBuilderCanvasQuestion;
  focusMode: QuestionFocusMode;
  onFocusIn: () => void;
  onDelete: () => void;
  onToggleRequired: (required: boolean) => void;
  onQuestionTitleChange: (title: string) => void;
  onOptionLabelChange: (optionId: string, label: string) => void;
  onRemoveOption: (optionId: string) => void;
  onAddOption: () => void;
  onProductsChange: (products: ProductServiceItem[]) => void;
  onBookableUsersChange: (users: FormBuilderBookableUser[]) => void;
  onQuestionSettingsChange: (settings: unknown) => void;
  canDelete: boolean;
  onLeadSourceOptionsChange: (options: FormQuestionOption[]) => void;
  autoSelectTitle?: boolean;
  autoSelectTitleToken?: number;
  onAutoSelectTitleConsumed?: () => void;
}) {
  const bookingQuestion = isBookingActionType(question.type);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: questionSortId(sectionId, question.id),
    data: { type: "question" },
    disabled: bookingQuestion,
    animateLayoutChanges: () => false,
  });

  const style = {
    transform: isDragging ? undefined : CSS.Translate.toString(transform),
    transition: isDragging ? undefined : transition,
  };

  return (
    <div onMouseDown={(e) => e.stopPropagation()}>
      <div
        ref={setNodeRef}
        style={style}
        className={isDragging ? "opacity-25" : undefined}
      >
        <FormBuilderCanvasQuestionBlock
          question={question}
          focusMode={focusMode}
          required={question.required}
          onFocusIn={onFocusIn}
          onDelete={onDelete}
          onToggleRequired={onToggleRequired}
          onQuestionTitleChange={onQuestionTitleChange}
          onOptionLabelChange={onOptionLabelChange}
          onRemoveOption={onRemoveOption}
          onAddOption={onAddOption}
          onProductsChange={onProductsChange}
          onBookableUsersChange={onBookableUsersChange}
          onQuestionSettingsChange={onQuestionSettingsChange}
          canDelete={canDelete}
          onLeadSourceOptionsChange={onLeadSourceOptionsChange}
          autoSelectTitle={autoSelectTitle}
          autoSelectTitleToken={autoSelectTitleToken}
          onAutoSelectTitleConsumed={onAutoSelectTitleConsumed}
          sortableListeners={listeners}
          sortableAttributes={attributes}
        />
      </div>
    </div>
  );
}

function SortablePairRow({
  sectionId,
  first,
  last,
  focusMode,
  canDeleteFirst,
  canDeleteLast,
  onFocusIn,
  onDeleteFirst,
  onDeleteLast,
}: {
  sectionId: string;
  first: FormBuilderCanvasQuestion;
  last: FormBuilderCanvasQuestion;
  focusMode: QuestionFocusMode;
  canDeleteFirst: boolean;
  canDeleteLast: boolean;
  onFocusIn: () => void;
  onDeleteFirst: () => void;
  onDeleteLast: () => void;
  onQuestionTitleChangeFirst: (title: string) => void;
  onQuestionTitleChangeLast: (title: string) => void;
}) {
  const intl = useIntl();

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: questionSortId(sectionId, first.id),
    data: { type: "question" },
    animateLayoutChanges: () => false,
  });

  const style = {
    transform: isDragging ? undefined : CSS.Translate.toString(transform),
    transition: isDragging ? undefined : transition,
  };

  const reorderButton = (
    <button
      type="button"
      className="flex h-8 w-8 shrink-0 items-center justify-center self-start rounded-full border border-[#E5E7EB] bg-white text-[#6B7280] cursor-grab active:cursor-grabbing touch-none hover:bg-[#F9FAFB]"
      aria-label={intl.formatMessage({
        id: "settings.requestsBookings.reorderQuestion",
      })}
      onClick={(e) => e.stopPropagation()}
      {...(listeners ?? {})}
      {...(attributes ?? {})}
    >
      <RxDragHandleDots2 size={18} />
    </button>
  );

  const idleReorderButton = (
    <button
      type="button"
      className="flex h-8 w-8 shrink-0 items-center justify-center self-start rounded-full border border-[#E5E7EB] bg-white text-[#6B7280] cursor-grab active:cursor-grabbing touch-none opacity-100 transition-opacity lg:opacity-0 lg:group-hover/section:opacity-100 lg:group-hover/question:opacity-100 hover:bg-[#F9FAFB] focus-visible:opacity-100"
      aria-label={intl.formatMessage({
        id: "settings.requestsBookings.reorderQuestion",
      })}
      onClick={(e) => e.stopPropagation()}
      {...(listeners ?? {})}
      {...(attributes ?? {})}
    >
      <RxDragHandleDots2 size={18} />
    </button>
  );

  const renderPreview = (
    question: FormBuilderCanvasQuestion,
    displayMode: "idle" | "focusIn" | "focusOut",
  ) => (
    <FormBuilderQuestionPreview
      questionTitle={question.questionTitle}
      category={question.category}
      type={question.type}
      displayMode={displayMode}
      required={question.required}
      embed
      hideQuestionTitle
      options={question.options}
      settings={question.settings}
      products={question.products}
      bookableUsers={question.bookableUsers}
      checkboxStackedOptions={question.checkboxStackedOptions}
    />
  );

  const columnsClass =
    "grid w-full min-w-0 grid-cols-1 gap-3 @md:grid-cols-2";

  const shell = (inner: ReactNode) => (
    <div onMouseDown={(e) => e.stopPropagation()}>
      <div
        ref={setNodeRef}
        style={style}
        className={isDragging ? "opacity-25" : undefined}
      >
        {inner}
      </div>
    </div>
  );

  if (focusMode === "in") {
    return shell(
      <div className="py-2">
        <div className="rounded-lg border border-[#E5E7EB] bg-[#F3F4F6] p-3">
          <div className="flex flex-row items-start gap-2">
            <div className={`${columnsClass} min-w-0 flex-1`}>
              <div className="min-w-0">
                <QuestionTitleHeading title={first.questionTitle} />
                <div className="pointer-events-none min-w-0 select-none opacity-60">
                  {renderPreview(first, "focusIn")}
                </div>
              </div>
              <div className="min-w-0">
                <QuestionTitleHeading title={last.questionTitle} />
                <div className="pointer-events-none min-w-0 select-none opacity-60">
                  {renderPreview(last, "focusIn")}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-center gap-2">
              {reorderButton}
              {canDeleteFirst ? (
                <button
                  type="button"
                  onClick={onDeleteFirst}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-red-500 hover:bg-red-50 cursor-pointer"
                  aria-label={intl.formatMessage({
                    id: "settings.requestsBookings.deleteQuestion",
                  })}
                >
                  <FiTrash2 size={16} />
                </button>
              ) : null}
              {canDeleteLast ? (
                <button
                  type="button"
                  onClick={onDeleteLast}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-red-500 hover:bg-red-50 cursor-pointer"
                  aria-label={intl.formatMessage({
                    id: "settings.requestsBookings.deleteQuestion",
                  })}
                >
                  <FiTrash2 size={16} />
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </div>,
    );
  }

  if (focusMode === "out") {
    return shell(
      <div className="relative py-2">
        <div
          role="button"
          tabIndex={0}
          onClick={onFocusIn}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onFocusIn();
            }
          }}
          className="relative rounded-lg border-2 border-[#4F46E5] bg-white p-4 cursor-pointer"
        >
          <FormBuilderSelectionHandles />
          <div className={columnsClass}>
            <div className="min-w-0">
              <QuestionTitleHeading title={first.questionTitle} />
              {renderPreview(first, "focusOut")}
            </div>
            <div className="min-w-0">
              <QuestionTitleHeading title={last.questionTitle} />
              {renderPreview(last, "focusOut")}
            </div>
          </div>
        </div>
        <FormBuilderLayoutToolbar />
      </div>,
    );
  }

  return shell(
    <div className="group/question py-1">
      <div className="flex items-start gap-2 rounded-lg border border-transparent hover:border-[#E5E7EB] hover:bg-[#F9FAFB] p-3 transition-colors">
        <div
          role="button"
          tabIndex={0}
          onClick={onFocusIn}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onFocusIn();
            }
          }}
          className="min-w-0 flex-1 text-start cursor-pointer"
        >
          <div className={columnsClass}>
            <div className="min-w-0">
              <QuestionTitleHeading title={first.questionTitle} />
              {renderPreview(first, "idle")}
            </div>
            <div className="min-w-0">
              <QuestionTitleHeading title={last.questionTitle} />
              {renderPreview(last, "idle")}
            </div>
          </div>
        </div>
        {idleReorderButton}
      </div>
    </div>,
  );
}
