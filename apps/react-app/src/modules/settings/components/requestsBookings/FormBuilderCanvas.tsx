import { useState, useRef, useEffect } from "react";
import { useDroppable } from "@dnd-kit/core";
import { useSortable, SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useIntl } from "react-intl";
import { FiPlus, FiTrash2, FiMenu, FiEdit3 } from "react-icons/fi";
import { FORM_CANVAS_DROP_ID, sectionSortId, questionSortId } from "./form-builder-dnd";
import {
  FormBuilderCanvasQuestionBlock,
  type FormBuilderCanvasQuestion,
  type QuestionFocusMode,
} from "./FormBuilderCanvasQuestionBlock";

export type { FormBuilderCanvasQuestion };

export interface FormBuilderCanvasSection {
  id: string;
  title: string;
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
  onDeleteQuestion: (sectionId: string, questionId: string) => void;
  onAddSection: (afterIndex: number) => void;
  focusedQuestion: { sectionId: string; questionId: string; mode: "in" | "out" } | null;
  onQuestionFocusIn: (sectionId: string, questionId: string) => void;
  onQuestionFocusOut: (sectionId: string, questionId: string) => void;
  onToggleQuestionRequired: (sectionId: string, questionId: string, required: boolean) => void;
  onUpdateQuestionTitle: (sectionId: string, questionId: string, title: string) => void;
  onCanvasBackgroundClick: () => void;
}

export function FormBuilderCanvas({
  formTitle,
  viewMode,
  sections,
  sectionSortIds,
  questionSortIdsBySection,
  onDeleteSection,
  onUpdateSectionTitle,
  onDeleteQuestion,
  onAddSection,
  focusedQuestion,
  onQuestionFocusIn,
  onQuestionFocusOut,
  onToggleQuestionRequired,
  onUpdateQuestionTitle,
  onCanvasBackgroundClick,
}: FormBuilderCanvasProps) {
  const intl = useIntl();
  const { setNodeRef, isOver } = useDroppable({ id: FORM_CANVAS_DROP_ID });

  const hasContent = sections.length > 0 && sections.some((s) => s.questions.length > 0);

  return (
    <div
      ref={setNodeRef}
      className={`bg-white rounded-lg border p-6 transition-all min-h-[320px] ${
        isOver ? "border-[#15803D] ring-2 ring-[#15803D]/20" : "border-[#E5E7EB]"
      } ${viewMode === "mobile" ? "w-[375px]" : "w-full max-w-[600px]"}`}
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
      {!hasContent && sections.length === 0 ? (
        <div
          className={`text-center py-12 text-sm rounded-lg border border-dashed ${
            isOver ? "border-[#15803D] bg-[#F0FDF4] text-[#15803D]" : "border-[#E5E7EB] text-[#9CA3AF]"
          }`}
        >
          {intl.formatMessage({ id: "settings.requestsBookings.dropQuestionsHint" })}
        </div>
      ) : (
        <SortableContext items={sectionSortIds} strategy={verticalListSortingStrategy}>
          <div className="flex flex-col gap-0">
            {sections.map((section, sectionIndex) => (
              <div key={section.id}>
                <BetweenSectionDropLine
                  onAdd={() => onAddSection(sectionIndex)}
                />
                <SortableSection
                  section={section}
                  questionSortIds={questionSortIdsBySection[section.id] ?? []}
                  onDeleteSection={onDeleteSection}
                  onUpdateSectionTitle={onUpdateSectionTitle}
                  onDeleteQuestion={onDeleteQuestion}
                  focusedQuestion={focusedQuestion}
                  onQuestionFocusIn={onQuestionFocusIn}
                  onQuestionFocusOut={onQuestionFocusOut}
                  onToggleQuestionRequired={onToggleQuestionRequired}
                  onUpdateQuestionTitle={onUpdateQuestionTitle}
                  onCanvasBackgroundClick={onCanvasBackgroundClick}
                />
              </div>
            ))}
            <BetweenSectionDropLine
              onAdd={() => onAddSection(sections.length)}
            />
          </div>
        </SortableContext>
      )}
    </div>
  );
}

function BetweenSectionDropLine({
  onAdd,
}: {
  onAdd: () => void;
}) {
  const intl = useIntl();
  const [hovered, setHovered] = useState(false);

  return (
    <div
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

function SortableSection({
  section,
  questionSortIds,
  onDeleteSection,
  onUpdateSectionTitle,
  onDeleteQuestion,
  focusedQuestion,
  onQuestionFocusIn,
  onQuestionFocusOut,
  onToggleQuestionRequired,
  onUpdateQuestionTitle,
  onCanvasBackgroundClick,
}: {
  section: FormBuilderCanvasSection;
  questionSortIds: string[];
  onDeleteSection: (sectionId: string) => void;
  onUpdateSectionTitle: (sectionId: string, title: string) => void;
  onDeleteQuestion: (sectionId: string, questionId: string) => void;
  focusedQuestion: { sectionId: string; questionId: string; mode: "in" | "out" } | null;
  onQuestionFocusIn: (sectionId: string, questionId: string) => void;
  onQuestionFocusOut: (sectionId: string, questionId: string) => void;
  onToggleQuestionRequired: (sectionId: string, questionId: string, required: boolean) => void;
  onUpdateQuestionTitle: (sectionId: string, questionId: string, title: string) => void;
  onCanvasBackgroundClick: () => void;
}) {
  const intl = useIntl();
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

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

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
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-lg border bg-white transition-colors ${
        isDragging ? "border-[#15803D] shadow-md opacity-60" : "border-[#E5E7EB]"
      }`}
    >
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-[#E5E7EB] bg-[#F9FAFB] rounded-t-lg">
        <button
          type="button"
          className="cursor-grab active:cursor-grabbing text-[#9CA3AF] hover:text-[#6B7280] touch-none"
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
            className="flex-1 text-sm font-semibold text-[#111827] bg-white border border-[#E5E7EB] rounded px-2 py-0.5 outline-none focus:border-[#4F46E5]"
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditingTitle(true)}
            className="flex-1 text-sm font-semibold text-[#111827] text-start bg-transparent border-0 cursor-text py-0 px-0"
          >
            {section.title}
          </button>
        )}

        <button
          type="button"
          onClick={() => setEditingTitle(true)}
          className="text-[#9CA3AF] hover:text-[#6B7280] cursor-pointer"
          title={intl.formatMessage({ id: "settings.requestsBookings.renameSection" })}
        >
          <FiEdit3 size={14} />
        </button>

        <button
          type="button"
          onClick={() => onDeleteSection(section.id)}
          className="text-[#9CA3AF] hover:text-red-500 cursor-pointer"
          title={intl.formatMessage({ id: "settings.requestsBookings.deleteSection" })}
        >
          <FiTrash2 size={14} />
        </button>
      </div>

      <div
        className="p-3 flex flex-col gap-2"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onCanvasBackgroundClick();
        }}
      >
        {section.questions.length === 0 ? (
          <p className="text-xs py-3 text-center rounded-md border border-dashed border-[#E5E7EB] text-[#9CA3AF]">
            {intl.formatMessage({ id: "settings.requestsBookings.sectionEmptyHint" })}
          </p>
        ) : (
          <SortableContext items={questionSortIds} strategy={verticalListSortingStrategy}>
            <div className="flex flex-col gap-0">
              {section.questions.map((q) => (
                <SortableQuestionRow
                  key={q.id}
                  sectionId={section.id}
                  question={q}
                  focusMode={
                    focusedQuestion?.sectionId === section.id &&
                    focusedQuestion.questionId === q.id
                      ? focusedQuestion.mode
                      : "none"
                  }
                  onFocusIn={() => onQuestionFocusIn(section.id, q.id)}
                  onFocusOut={() => onQuestionFocusOut(section.id, q.id)}
                  onDelete={() => onDeleteQuestion(section.id, q.id)}
                  onToggleRequired={(required) =>
                    onToggleQuestionRequired(section.id, q.id, required)
                  }
                  onQuestionTitleChange={(title) =>
                    onUpdateQuestionTitle(section.id, q.id, title)
                  }
                />
              ))}
            </div>
          </SortableContext>
        )}
      </div>
    </div>
  );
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
}: {
  sectionId: string;
  question: FormBuilderCanvasQuestion;
  focusMode: QuestionFocusMode;
  onFocusIn: () => void;
  onFocusOut: () => void;
  onDelete: () => void;
  onToggleRequired: (required: boolean) => void;
  onQuestionTitleChange: (title: string) => void;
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
        sortableListeners={listeners}
        sortableAttributes={attributes}
      />
    </div>
  );
}
