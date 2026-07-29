import { useCallback, useMemo, useState } from "react";
import { useIntl } from "react-intl";
import { FiArrowLeft, FiMonitor, FiSmartphone, FiLayout, FiPlus, FiArrowRight } from "react-icons/fi";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { arrayMove as sortableArrayMove } from "@dnd-kit/sortable";
import { SyncfusionButton } from "@jadwalh-field/ui";
import { findPaletteItem, type FormQuestionCategory } from "./form-builder-catalog";
import { FormBuilderManagePanel } from "./FormBuilderManagePanel";
import { FormBuilderCanvas, type FormBuilderCanvasSection } from "./FormBuilderCanvas";
import { PaletteDragPreview } from "./FormBuilderPaletteItemRow";
import {
  ADD_SECTION_DRAG_ID,
  FORM_CANVAS_DROP_ID,
  parsePaletteDragId,
  parseSectionDropId,
  parseSectionSortId,
  parseQuestionSortId,
  parseSectionGapId,
  parseQuestionGapId,
  sectionSortId,
  type FormBuilderAddQuestionPayload,
} from "./form-builder-dnd";

type ViewMode = "desktop" | "mobile";

interface FormQuestion {
  id: string;
  category: FormQuestionCategory;
  type: string;
  label: string;
  questionTitle: string;
  required: boolean;
}

interface FormSection {
  id: string;
  title: string;
  questions: FormQuestion[];
}

interface FormBuilderPageProps {
  formId: number;
  formTitle: string;
  onCancel: () => void;
}

export function FormBuilderPage({ formId, formTitle, onCancel }: FormBuilderPageProps) {
  const intl = useIntl();
  const isRTL = intl.locale === "ar";

  const [viewMode, setViewMode] = useState<ViewMode>("desktop");
  const [sections, setSections] = useState<FormSection[]>([]);
  const [activeDrag, setActiveDrag] = useState<FormBuilderAddQuestionPayload | null>(null);
  const [activeSectionDrag, setActiveSectionDrag] = useState<string | null>(null);
  const [activeQuestionDrag, setActiveQuestionDrag] = useState<string | null>(null);
  const [isDraggingAddSection, setIsDraggingAddSection] = useState(false);
  const [focusedQuestion, setFocusedQuestion] = useState<{
    sectionId: string;
    questionId: string;
    mode: "in" | "out";
  } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const buildQuestion = useCallback(
    ({ category, type }: FormBuilderAddQuestionPayload): FormQuestion => {
      const paletteItem = findPaletteItem(category, type);
      const label = paletteItem
        ? intl.formatMessage({ id: paletteItem.labelKey })
        : type;
      return {
        id: `q_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        category,
        type,
        label,
        questionTitle: intl.formatMessage({
          id: "settings.requestsBookings.defaultQuestionTitle",
        }),
        required: false,
      };
    },
    [intl],
  );

  const addQuestionToSection = useCallback(
    (
      sectionId: string | null,
      payload: FormBuilderAddQuestionPayload,
      insertIndex?: number,
    ) => {
      const question = buildQuestion(payload);
      setSections((prev) => {
        let next: FormSection[];
        if (prev.length === 0) {
          next = [
            {
              id: `section_${Date.now()}`,
              title: intl.formatMessage({ id: "settings.requestsBookings.defaultSectionTitle" }),
              questions: [question],
            },
          ];
        } else {
          const targetId = sectionId ?? prev[prev.length - 1].id;
          const idx = prev.findIndex((s) => s.id === targetId);
          const insertAt = idx >= 0 ? idx : prev.length - 1;
          next = prev.map((s, i) => {
            if (i !== insertAt) return s;
            const questions = [...s.questions];
            if (insertIndex !== undefined && insertIndex >= 0) {
              questions.splice(insertIndex, 0, question);
            } else {
              questions.push(question);
            }
            return { ...s, questions };
          });
        }
        const targetSection = next.find((s) => s.questions.some((q) => q.id === question.id));
        if (targetSection) {
          setFocusedQuestion({
            sectionId: targetSection.id,
            questionId: question.id,
            mode: "in",
          });
        }
        return next;
      });
    },
    [buildQuestion, intl],
  );

  const addSection = useCallback((insertIndex?: number) => {
    setSections((prev) => {
      const count = prev.length + 1;
      const newSection: FormSection = {
        id: `section_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        title: `Section ${count}`,
        questions: [],
      };
      if (insertIndex !== undefined && insertIndex >= 0 && insertIndex <= prev.length) {
        const copy = [...prev];
        copy.splice(insertIndex, 0, newSection);
        return copy;
      }
      return [...prev, newSection];
    });
  }, []);

  const deleteSection = useCallback((sectionId: string) => {
    setSections((prev) => prev.filter((s) => s.id !== sectionId));
  }, []);

  const updateSectionTitle = useCallback((sectionId: string, title: string) => {
    setSections((prev) =>
      prev.map((s) => (s.id === sectionId ? { ...s, title } : s)),
    );
  }, []);

  const deleteQuestion = useCallback((sectionId: string, questionId: string) => {
    setSections((prev) =>
      prev.map((s) =>
        s.id === sectionId
          ? { ...s, questions: s.questions.filter((q) => q.id !== questionId) }
          : s,
      ),
    );
    setFocusedQuestion((prev) =>
      prev?.questionId === questionId ? null : prev,
    );
  }, []);

  const handleQuestionFocusIn = useCallback((sectionId: string, questionId: string) => {
    setFocusedQuestion({ sectionId, questionId, mode: "in" });
  }, []);

  const handleQuestionFocusOut = useCallback((sectionId: string, questionId: string) => {
    setFocusedQuestion((prev) => {
      if (prev?.sectionId === sectionId && prev.questionId === questionId) {
        return { sectionId, questionId, mode: "out" };
      }
      return prev;
    });
  }, []);

  const handleCanvasBackgroundClick = useCallback(() => {
    setFocusedQuestion((prev) => {
      if (!prev) return null;
      if (prev.mode === "in") {
        return { ...prev, mode: "out" };
      }
      return null;
    });
  }, []);

  const toggleQuestionRequired = useCallback(
    (sectionId: string, questionId: string, required: boolean) => {
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                questions: s.questions.map((q) =>
                  q.id === questionId ? { ...q, required } : q,
                ),
              }
            : s,
        ),
      );
    },
    [],
  );

  const updateQuestionTitle = useCallback(
    (sectionId: string, questionId: string, questionTitle: string) => {
      setSections((prev) =>
        prev.map((s) =>
          s.id === sectionId
            ? {
                ...s,
                questions: s.questions.map((q) =>
                  q.id === questionId ? { ...q, questionTitle } : q,
                ),
              }
            : s,
        ),
      );
    },
    [],
  );

  const handleDragStart = (event: DragStartEvent) => {
    if (event.active.id === ADD_SECTION_DRAG_ID) {
      setIsDraggingAddSection(true);
      return;
    }
    const palettePayload = parsePaletteDragId(event.active.id);
    if (palettePayload) {
      setActiveDrag(palettePayload);
      return;
    }
    const sectionId = parseSectionSortId(event.active.id);
    if (sectionId) {
      setActiveSectionDrag(sectionId);
      return;
    }
    const questionInfo = parseQuestionSortId(event.active.id);
    if (questionInfo) {
      setActiveQuestionDrag(questionInfo.questionId);
    }
  };

  const moveSectionToGap = useCallback((draggedSectionId: string, gapIndex: number) => {
    setSections((prev) => {
      const oldIdx = prev.findIndex((s) => s.id === draggedSectionId);
      if (oldIdx === -1) return prev;
      let newIdx = Math.min(Math.max(gapIndex, 0), prev.length);
      if (oldIdx < newIdx) newIdx -= 1;
      if (oldIdx === newIdx) return prev;
      const copy = [...prev];
      const [item] = copy.splice(oldIdx, 1);
      copy.splice(newIdx, 0, item);
      return copy;
    });
  }, []);

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveDrag(null);
    setActiveSectionDrag(null);
    setActiveQuestionDrag(null);
    setIsDraggingAddSection(false);

    if (String(event.active.id) === ADD_SECTION_DRAG_ID) {
      if (!event.over) return;
      const overId = String(event.over.id);
      const gapIndex = parseSectionGapId(overId);
      if (gapIndex !== null) {
        addSection(gapIndex);
        return;
      }
      if (overId === FORM_CANVAS_DROP_ID) {
        addSection();
      }
      return;
    }
    const palettePayload = parsePaletteDragId(event.active.id);
    if (palettePayload) {
      if (!event.over) return;
      const overId = String(event.over.id);
      const questionGap = parseQuestionGapId(overId);
      if (questionGap) {
        addQuestionToSection(questionGap.sectionId, palettePayload, questionGap.index);
        return;
      }
      if (overId === FORM_CANVAS_DROP_ID) {
        addQuestionToSection(null, palettePayload);
        return;
      }
      const dropSectionId = parseSectionDropId(overId);
      if (dropSectionId) {
        addQuestionToSection(dropSectionId, palettePayload);
        return;
      }
      const sortSectionId = parseSectionSortId(overId);
      if (sortSectionId) {
        addQuestionToSection(sortSectionId, palettePayload);
        return;
      }
      return;
    }

    const draggedSectionId = parseSectionSortId(event.active.id);
    if (draggedSectionId) {
      if (!event.over) return;
      const overId = String(event.over.id);
      const gapIndex = parseSectionGapId(overId);
      if (gapIndex !== null) {
        moveSectionToGap(draggedSectionId, gapIndex);
        return;
      }
      const overSectionId = parseSectionSortId(overId);
      if (!overSectionId) return;

      setSections((prev) => {
        const oldIdx = prev.findIndex((s) => s.id === draggedSectionId);
        const newIdx = prev.findIndex((s) => s.id === overSectionId);
        if (oldIdx === -1 || newIdx === -1) return prev;
        return sortableArrayMove(prev, oldIdx, newIdx);
      });
      return;
    }

    const draggedQuestion = parseQuestionSortId(event.active.id);
    if (!draggedQuestion || !event.over) return;

    const overStr = String(event.over.id);
    const overQuestion = parseQuestionSortId(overStr);
    const overSectionPalette = parseSectionDropId(overStr);
    const overQuestionGap = parseQuestionGapId(overStr);

    setSections((prev) => {
      const sourceSection = prev.find((s) => s.id === draggedQuestion.sectionId);
      if (!sourceSection) return prev;
      const qIdx = sourceSection.questions.findIndex((q) => q.id === draggedQuestion.questionId);
      if (qIdx === -1) return prev;
      const [movedQuestion] = sourceSection.questions.splice(qIdx, 1);

      const insertAtGap = (
        targetSectionId: string,
        index: number,
      ): FormSection[] => {
        const targetSection = prev.find((s) => s.id === targetSectionId);
        if (!targetSection) {
          sourceSection.questions.splice(qIdx, 0, movedQuestion);
          return [...prev];
        }
        let insertAt = index;
        if (
          draggedQuestion.sectionId === targetSectionId &&
          qIdx < insertAt
        ) {
          insertAt -= 1;
        }
        insertAt = Math.max(0, Math.min(insertAt, targetSection.questions.length));
        targetSection.questions.splice(insertAt, 0, movedQuestion);
        return prev.map((s) => {
          if (s.id === sourceSection!.id) return { ...sourceSection! };
          if (s.id === targetSection.id) return { ...targetSection };
          return s;
        });
      };

      if (overQuestionGap) {
        return insertAtGap(overQuestionGap.sectionId, overQuestionGap.index);
      }

      if (overQuestion) {
        if (overQuestion.sectionId === draggedQuestion.sectionId) {
          const newQIdx = sourceSection.questions.findIndex((q) => q.id === overQuestion.questionId);
          if (newQIdx !== -1) {
            sourceSection.questions.splice(newQIdx, 0, movedQuestion);
          } else {
            sourceSection.questions.push(movedQuestion);
          }
          return prev.map((s) => (s.id === sourceSection!.id ? { ...sourceSection! } : s));
        }

        const targetSection = prev.find((s) => s.id === overQuestion.sectionId);
        if (targetSection) {
          const newQIdx = targetSection.questions.findIndex((q) => q.id === overQuestion.questionId);
          if (newQIdx !== -1) {
            targetSection.questions.splice(newQIdx, 0, movedQuestion);
          } else {
            targetSection.questions.push(movedQuestion);
          }
          return prev.map((s) => {
            if (s.id === sourceSection!.id) return { ...sourceSection! };
            if (s.id === targetSection.id) return { ...targetSection };
            return s;
          });
        }
      }

      if (overSectionPalette) {
        const targetSection = prev.find((s) => s.id === overSectionPalette);
        if (targetSection) {
          targetSection.questions.push(movedQuestion);
          return prev.map((s) => {
            if (s.id === sourceSection!.id) return { ...sourceSection! };
            if (s.id === targetSection.id) return { ...targetSection };
            return s;
          });
        }
      }

      sourceSection.questions.splice(qIdx, 0, movedQuestion);
      return [...prev];
    });
  };

  const handleDragCancel = () => {
    setActiveDrag(null);
    setActiveSectionDrag(null);
    setActiveQuestionDrag(null);
    setIsDraggingAddSection(false);
  };

  const canvasSections: FormBuilderCanvasSection[] = sections.map((s) => ({
    id: s.id,
    title: s.title,
    questions: s.questions.map((q) => ({
      id: q.id,
      label: q.label,
      questionTitle: q.questionTitle,
      category: q.category,
      type: q.type,
      required: q.required,
    })),
  }));

  const overlayItem = activeDrag ? findPaletteItem(activeDrag.category, activeDrag.type) : null;

  const sectionSortIds = useMemo(() => sections.map((s) => sectionSortId(s.id)), [sections]);

  const questionSortIdsBySection = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const s of sections) {
      map[s.id] = s.questions.map((q) => `ques:${s.id}:${q.id}`);
    }
    return map;
  }, [sections]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center justify-between px-4 py-3 border-b border-[#E5E7EB] bg-white">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex items-center gap-1 text-sm text-[#111827] hover:text-[#111827] cursor-pointer bg-transparent border-0"
          >
            {isRTL ? <FiArrowRight size={16} /> : <FiArrowLeft size={16} />}
          </button>
          <span className="text-md font-medium text-[#111827] truncate">{formTitle}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-[#E5E7EB] overflow-hidden">
            <button
              type="button"
              onClick={() => setViewMode("desktop")}
              className={`flex items-center gap-1 px-3 py-1.5 text-sm cursor-pointer transition-colors ${
                viewMode === "desktop"
                  ? "bg-[#111827] text-white"
                  : "bg-white text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              <FiMonitor size={14} />
              <span>{intl.formatMessage({ id: "settings.requestsBookings.desktopView" })}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("mobile")}
              className={`flex items-center gap-1 px-3 py-1.5 text-sm cursor-pointer transition-colors ${
                viewMode === "mobile"
                  ? "bg-[#111827] text-white"
                  : "bg-white text-[#6B7280] hover:text-[#111827]"
              }`}
            >
              <FiSmartphone size={14} />
              <span>{intl.formatMessage({ id: "settings.requestsBookings.mobileView" })}</span>
            </button>
          </div>

          <SyncfusionButton
            variant="outline"
            className="rounded-lg"
            style={{ boxShadow: "none" }}
            onClick={onCancel}
          >
            {intl.formatMessage({ id: "settings.requestsBookings.cancel" })}
          </SyncfusionButton>
          <SyncfusionButton variant="primary" className="rounded-lg" style={{ boxShadow: "none" }}>
            {intl.formatMessage({ id: "settings.requestsBookings.save" })}
          </SyncfusionButton>
        </div>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <div className="flex flex-1 min-h-0 overflow-hidden">
          <div className="flex-1 flex items-start justify-center p-6 bg-[#F9FAFB] overflow-y-auto">
            <FormBuilderCanvas
              formTitle={formTitle}
              viewMode={viewMode}
              sections={canvasSections}
              sectionSortIds={sectionSortIds}
              questionSortIdsBySection={questionSortIdsBySection}
              onDeleteSection={deleteSection}
              onUpdateSectionTitle={updateSectionTitle}
              onDeleteQuestion={deleteQuestion}
              onAddSection={addSection}
              focusedQuestion={focusedQuestion}
              onQuestionFocusIn={handleQuestionFocusIn}
              onQuestionFocusOut={handleQuestionFocusOut}
              onToggleQuestionRequired={toggleQuestionRequired}
              onUpdateQuestionTitle={updateQuestionTitle}
              onCanvasBackgroundClick={handleCanvasBackgroundClick}
            />
          </div>

          <FormBuilderManagePanel
            formId={formId}
            onAddSection={() => addSection()}
            onAddQuestion={(payload) => addQuestionToSection(null, payload)}
          />
        </div>

        <DragOverlay dropAnimation={null}>
          {isDraggingAddSection ? (
            <div className="flex w-[280px] items-center gap-3 rounded-lg border border-[#15803D] bg-white px-3 py-2.5 shadow-md text-sm font-medium text-[#374151]">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#E5E7EB] bg-[#F9FAFB] text-[#6B7280]">
                <FiLayout size={16} />
              </span>
              <span className="flex items-center gap-1.5">
                <FiPlus size={14} className="text-[#15803D]" />
                {intl.formatMessage({ id: "settings.requestsBookings.addSection" })}
              </span>
            </div>
          ) : overlayItem ? (
            <PaletteDragPreview item={overlayItem} />
          ) : activeSectionDrag ? (
            <div className="rounded-lg border border-[#15803D] bg-white px-4 py-2.5 shadow-md text-sm font-semibold text-[#111827]">
              {sections.find((s) => s.id === activeSectionDrag)?.title ?? ""}
            </div>
          ) : activeQuestionDrag ? (
            <div className="rounded-lg border border-[#15803D] bg-white px-3 py-2 shadow-md text-sm text-[#374151]">
              {sections
                .flatMap((s) => s.questions)
                .find((q) => q.id === activeQuestionDrag)
                ?.questionTitle ?? ""}
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
