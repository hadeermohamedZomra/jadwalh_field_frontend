import {
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { restrictToVerticalAxis } from "@dnd-kit/modifiers";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { CSSProperties } from "react";
import { useIntl } from "react-intl";
import { FiMoreHorizontal } from "react-icons/fi";
import { RxDragHandleDots2 } from "react-icons/rx";
import { DropdownMenu } from "@jadwalh-field/ui";
import type { ColorRule } from "./types";

export interface ColorRulesListProps {
  rules: ColorRule[];
  userNameById: Map<string, string>;
  onReorder: (orderedIds: string[]) => void;
  onRowClick: (rule: ColorRule) => void;
  onRequestDelete: (rule: ColorRule) => void;
}

function SortableRuleRow({
  rule,
  summaryLine,
  onRowClick,
  onRequestDelete,
  isRTL,
}: {
  rule: ColorRule;
  summaryLine: string;
  onRowClick: (rule: ColorRule) => void;
  onRequestDelete: (rule: ColorRule) => void;
  isRTL: boolean;
}) {
  const intl = useIntl();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: String(rule.id) });

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const ariaReorder = intl.formatMessage({
    id: "settings.calendar.reorderRule",
  });
  const ariaRowActions = intl.formatMessage({
    id: "settings.calendar.rowActions",
  });

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex min-h-[52px] items-center gap-3 rounded-lg border border-[#E5E7EB] bg-white px-4 py-2 ${
        isDragging ? "z-10 opacity-95 ring-2 ring-[#0D2B46]/10 shadow-sm" : ""
      }`}
    >
      <span
        className="inline-flex min-h-10 min-w-10 shrink-0 cursor-grab items-center justify-center text-[#9CA3AF] select-none touch-none active:cursor-grabbing"
        aria-label={ariaReorder}
        {...attributes}
        {...listeners}
      >
        <RxDragHandleDots2 className="h-5 w-5" />
      </span>
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-3 truncate text-start text-sm font-normal leading-snug text-[#111827] hover:underline"
        onClick={() => onRowClick(rule)}
      >
        <span
          className="h-7 w-7 shrink-0 rounded border border-[#D1D5DB] shadow-inner"
          style={{ backgroundColor: rule.color }}
          aria-hidden
        />
        <span className="min-w-0 flex-1 truncate">{summaryLine}</span>
      </button>
      <DropdownMenu
        isRTL={isRTL}
        align={isRTL ? "left" : "right"}
        width={160}
        trigger={
          <button
            type="button"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#6B7280] hover:bg-[#F3F4F6]"
            aria-label={ariaRowActions}
            onClick={(e) => e.stopPropagation()}
          >
            <FiMoreHorizontal className="h-5 w-5" />
          </button>
        }
      >
        {(close) => (
          <div className="py-1">
            <button
              type="button"
              className="w-full cursor-pointer px-4 py-2 text-start text-sm text-[#374151] hover:bg-gray-50"
              onClick={() => {
                close();
                onRowClick(rule);
              }}
            >
              {intl.formatMessage({ id: "settings.calendar.editRule" })}
            </button>
            <button
              type="button"
              className="w-full cursor-pointer px-4 py-2 text-start text-sm text-red-600 hover:bg-red-50"
              onClick={() => {
                close();
                onRequestDelete(rule);
              }}
            >
              {intl.formatMessage({ id: "settings.calendar.deleteRule" })}
            </button>
          </div>
        )}
      </DropdownMenu>
    </div>
  );
}

export function ColorRulesList({
  rules,
  userNameById,
  onReorder,
  onRowClick,
  onRequestDelete,
}: ColorRulesListProps) {
  const intl = useIntl();
  const isRTL = intl.locale === "ar";

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIndex = rules.findIndex((r) => String(r.id) === String(active.id));
    const newIndex = rules.findIndex((r) => String(r.id) === String(over.id));
    if (oldIndex < 0 || newIndex < 0) return;
    const next = arrayMove(rules, oldIndex, newIndex);
    onReorder(next.map((r) => String(r.id)));
  };

  const formatSummary = (rule: ColorRule) => {
    if (rule.apply_type === "assigned_to") {
      const name =
        userNameById.get(rule.apply_value) ?? (rule.apply_value ?? "?");
      return intl.formatMessage(
        { id: "settings.calendar.ruleSummaryAssignedToName" },
        { name },
      );
    }
    return intl.formatMessage(
      { id: "settings.calendar.ruleSummaryTitleContainsPhrase" },
      { text: rule.apply_value },
    );
  };

  if (rules.length === 0) {
    return null;
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      modifiers={[restrictToVerticalAxis]}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={rules.map((r) => String(r.id))}
        strategy={verticalListSortingStrategy}
      >
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {rules.map((rule) => (
            <li key={String(rule.id)} className="list-none">
              <SortableRuleRow
                rule={rule}
                summaryLine={formatSummary(rule)}
                onRowClick={onRowClick}
                onRequestDelete={onRequestDelete}
                isRTL={isRTL}
              />
            </li>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
