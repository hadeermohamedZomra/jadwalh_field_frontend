import { useId, useMemo, useState } from "react";
import type { CSSProperties, HTMLAttributes } from "react";
import { useIntl } from "react-intl";
import type { IntlShape } from "react-intl";
import {
  DndContext,
  DragOverlay,
  type DragEndEvent,
  type DragStartEvent,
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
import { FiChevronDown, FiMoreHorizontal, FiPlus } from "react-icons/fi";
import { RxDragHandleDots2 } from "react-icons/rx";
import { DeleteConfirmationModal, DropdownMenu } from "@jadwalh-field/ui";
import type { CustomField, CustomFieldModuleId } from "./types";
import { getCustomFieldDefaultLabel } from "./getCustomFieldDefaultLabel";
import { ownerEntityTypeMatchesModule } from "./parseCustomFieldsResponse";

/** Snappy sibling shifts while dragging; long ease-outs feel like input lag. */
const SORTABLE_LAYOUT_TRANSITION = {
  duration: 180,
  easing: "cubic-bezier(0.25, 0.82, 0.35, 1)",
} as const;

export interface ModuleCustomFieldsCardProps {
  moduleType: CustomFieldModuleId;
  title: string;
  descriptionLine: string;
  unarchivedFields: CustomField[];
  archivedFields: CustomField[];
  onAddField: () => void;
  onRemoveField: (fieldId: string) => void;
  onArchiveField: (fieldId: string) => void;
  onUnarchiveField: (fieldId: string) => void;
  onUpdateField: (fieldId: string) => void;
  /** Unarchived field ids in the new order after a drag-and-drop reorder. */
  onFieldsReorder?: (orderedFieldIds: string[]) => void;
  /** Disable drag while the parent persists reorder (e.g. API in flight). */
  reorderDisabled?: boolean;
}

function FieldListRow({
  f,
  moduleType,
  isArchived,
  formatMessage,
  isRTL,
  onRequestRemove,
  onRequestArchive,
  onUnarchiveField,
  onUpdateField,
  sortable,
}: {
  f: CustomField;
  isArchived: boolean;
  formatMessage: IntlShape["formatMessage"];
  isRTL: boolean;
  onRequestRemove: (id: string) => void;
  onRequestArchive: (id: string) => void;
  onUnarchiveField: (id: string) => void;
  onUpdateField: (id: string) => void;
  moduleType: CustomFieldModuleId;
  sortable?: {
    setNodeRef: (node: HTMLElement | null) => void;
    style: CSSProperties;
    attributes: HTMLAttributes<HTMLElement>;
    listeners: Record<string, unknown> | undefined;
    isDragging: boolean;
  };
}) {
  const defaultLine = getCustomFieldDefaultLabel(f, formatMessage);
  const canEditField = ownerEntityTypeMatchesModule(
    f.owner_entity_type,
    moduleType,
  );
  const titleOpensEditModal =
    Boolean(sortable && canEditField && f.id != null && !isArchived);
  const titleCursorClass =
    titleOpensEditModal || (canEditField && !isArchived && !sortable)
      ? "cursor-pointer"
      : sortable && !isArchived
        ? "cursor-grab"
        : "cursor-default";

  return (
    <li
      ref={sortable?.setNodeRef}
      style={sortable?.style}
      {...(sortable?.attributes ?? {})}
      {...(sortable?.listeners ?? {})}
      className={
        isArchived
          ? "mt-2 flex min-h-[40px] min-w-0 list-none items-center gap-2 rounded-lg border border-dashed border-[#D1D5DB] bg-[#FAFAFA] py-1 pl-1 pr-2 sm:gap-3 sm:pl-2 sm:pr-4 first:mt-0"
          : `mt-2 flex min-h-[40px] min-w-0 list-none items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] py-1 pl-1 pr-2 sm:gap-3 sm:pl-2 sm:pr-4 first:mt-0${
              sortable
                ? " cursor-grab select-none touch-none shadow-sm active:cursor-grabbing"
                : " cursor-grab select-none [touch-action:none] active:cursor-grabbing"
            }${sortable?.isDragging ? " z-10 opacity-95 ring-2 ring-[#0D2B46]/20" : ""}`
      }
    >
      {isArchived ? (
        <span className="inline-flex min-h-10 min-w-10 shrink-0" aria-hidden />
      ) : (
        <span
          className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center text-[#9CA3AF]"
          aria-hidden
          title={formatMessage({
            id: "settings.customFields.reorder",
          })}
        >
          <RxDragHandleDots2 className="h-5 w-5 text-[#6B7280]" aria-hidden />
        </span>
      )}
      <div
        className={`flex min-w-0 flex-1 items-center justify-start gap-2 sm:gap-3${
          sortable && !isArchived ? " cursor-grab" : ""
        }`}
      >
        <p
          className={`min-w-0 max-w-[42%] shrink-0 truncate text-xs font-medium text-[#111827] sm:max-w-[220px] sm:w-[220px] ${titleCursorClass}`}
          onPointerDown={
            titleOpensEditModal ? (e) => e.stopPropagation() : undefined
          }
          onMouseDown={
            titleOpensEditModal ? (e) => e.stopPropagation() : undefined
          }
          onTouchStart={
            titleOpensEditModal ? (e) => e.stopPropagation() : undefined
          }
          onClick={
            titleOpensEditModal ? () => onUpdateField(f.id!) : undefined
          }
        >
          {f.title}
        </p>
        <div
          className={`flex min-w-0 flex-1 items-center justify-between gap-2 sm:gap-3${
            sortable && !isArchived ? " cursor-grab" : ""
          }`}
        >
          <p
            className={`min-w-0 flex-1 truncate text-end text-11 leading-snug text-[#374151] sm:text-xs sm:leading-normal${
              sortable && !isArchived ? " cursor-grab" : ""
            }`}
          >
            {defaultLine}
          </p>
          {canEditField && (
            <DropdownMenu
              width={160}
              isRTL={isRTL}
              trigger={
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onMouseDown={(e) => e.stopPropagation()}
                  className="cursor-pointer inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-[#6B7280] transition hover:bg-[#F3F4F6] hover:text-[#111827]"
                  aria-label={formatMessage({
                    id: "settings.customFields.rowActions",
                  })}
                >
                  <FiMoreHorizontal className="h-4 w-4 text-[#0D2B46]" />
                </button>
              }
            >
              {(close) => (
                <div>
                  <div className="py-1">
                    {isArchived && (
                      <button
                        type="button"
                        onClick={() => {
                          onRequestRemove(f.id!);
                          close();
                        }}
                        className="w-full cursor-pointer px-4 py-2 text-start text-sm text-[#374151]"
                      >
                        {formatMessage({ id: "settings.customFields.remove" })}
                      </button>
                    )}
                  </div>
                  {!isArchived && (
                    <div className="py-1">
                      <button
                        type="button"
                        onClick={() => {
                          onRequestArchive(f.id!);
                          close();
                        }}
                        className="w-full cursor-pointer px-4 py-2 text-start text-sm text-[#374151]"
                      >
                        {formatMessage({ id: "client.list.archive" })}
                      </button>
                    </div>
                  )}
                  {isArchived && (
                    <div className="py-1">
                      <button
                        type="button"
                        onClick={() => {
                          onUnarchiveField(f.id!);
                          close();
                        }}
                        className="w-full cursor-pointer px-4 py-2 text-start text-sm text-[#374151]"
                      >
                        {formatMessage({ id: "client.list.unarchive" })}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </DropdownMenu>
          )}
        </div>
      </div>
    </li>
  );
}

function SortableUnarchivedFieldRow({
  f,
  formatMessage,
  isRTL,
  moduleType,
  onRequestRemove,
  onRequestArchive,
  onUnarchiveField,
  onUpdateField,
}: {
  f: CustomField;
  formatMessage: IntlShape["formatMessage"];
  isRTL: boolean;
  onRequestRemove: (id: string) => void;
  onRequestArchive: (id: string) => void;
  onUnarchiveField: (id: string) => void;
  onUpdateField: (id: string) => void;
  moduleType: CustomFieldModuleId;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: f.id!,
    transition: SORTABLE_LAYOUT_TRANSITION,
  });
  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    position: "relative",
    willChange: isDragging ? "transform" : undefined,
    // Source row stays as layout placeholder; overlay follows the pointer.
    opacity: isDragging ? 0 : undefined,
  };
  return (
    <FieldListRow
      f={f}
      isArchived={false}
      formatMessage={formatMessage}
      isRTL={isRTL}
      onRequestRemove={onRequestRemove}
      onRequestArchive={onRequestArchive}
      onUnarchiveField={onUnarchiveField}
      onUpdateField={onUpdateField}
      moduleType={moduleType}
      sortable={{
        setNodeRef,
        style,
        attributes,
        listeners,
        isDragging,
      }}
    />
  );
}

export function ModuleCustomFieldsCard({
  moduleType,
  title,
  descriptionLine,
  unarchivedFields,
  archivedFields,
  onAddField,
  onRemoveField,
  onFieldsReorder,
  reorderDisabled = false,
  onArchiveField,
  onUnarchiveField,
  onUpdateField,
}: ModuleCustomFieldsCardProps) {
  const { formatMessage, locale } = useIntl();
  const isRTL = locale === "ar";
  const isCompletelyEmpty =
    unarchivedFields.length === 0 && archivedFields.length === 0;
  const canReorder = Boolean(onFieldsReorder);
  const sortableIds = useMemo(
    () => unarchivedFields.map((x) => x.id!).filter(Boolean),
    [unarchivedFields],
  );

  const sensors = useSensors(
    // Drag starts only from the handle; title stays single-click edit.
    useSensor(PointerSensor, { activationConstraint: { distance: 0 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const [activeDragField, setActiveDragField] = useState<CustomField | null>(
    null,
  );
  const [dragOverlayWidth, setDragOverlayWidth] = useState<number | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [removeTarget, setRemoveTarget] = useState<{
    id: string;
    title: string;
  } | null>(null);
  const [archivedSectionOpen, setArchivedSectionOpen] = useState(false);
  const archivedListDomId = useId();

  const openArchiveConfirm = (fieldId: string) => {
    const f = unarchivedFields.find((x) => x.id === fieldId);
    setArchiveTarget({ id: fieldId, title: f?.title ?? "" });
  };

  const openRemoveConfirm = (fieldId: string) => {
    const f = archivedFields.find((x) => x.id === fieldId);
    setRemoveTarget({ id: fieldId, title: f?.title ?? "" });
  };

  const handleDragStart = (event: DragStartEvent) => {
    const id = String(event.active.id);
    setActiveDragField(unarchivedFields.find((x) => x.id === id) ?? null);
    const applyWidth = () => {
      const r =
        event.active.rect.current.initial ??
        event.active.rect.current.translated;
      if (r?.width) setDragOverlayWidth(r.width);
    };
    applyWidth();
    requestAnimationFrame(applyWidth);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setDragOverlayWidth(null);
    setActiveDragField(null);
    const { active, over } = event;
    if (!over || active.id === over.id || !onFieldsReorder) return;
    const oldIndex = sortableIds.indexOf(String(active.id));
    const newIndex = sortableIds.indexOf(String(over.id));
    if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return;
    onFieldsReorder(arrayMove(sortableIds, oldIndex, newIndex));
  };

  const handleDragCancel = () => {
    setDragOverlayWidth(null);
    setActiveDragField(null);
  };

  const unarchivedList = (
    <ul
      className="relative isolate m-0 flex list-none flex-col p-0"
      aria-label={formatMessage({
        id: "settings.customFields.unarchivedList",
      })}
    >
      {unarchivedFields.map((f) =>
        canReorder ? (
          <SortableUnarchivedFieldRow
            key={f.id}
            f={f}
            formatMessage={formatMessage}
            isRTL={isRTL}
            onRequestRemove={openRemoveConfirm}
            onRequestArchive={openArchiveConfirm}
            onUnarchiveField={onUnarchiveField}
            onUpdateField={onUpdateField}
            moduleType={moduleType}
          />
        ) : (
          <FieldListRow
            key={f.id}
            f={f}
            isArchived={false}
            formatMessage={formatMessage}
            isRTL={isRTL}
            onRequestRemove={openRemoveConfirm}
            onRequestArchive={openArchiveConfirm}
            onUnarchiveField={onUnarchiveField}
            onUpdateField={onUpdateField}
            moduleType={moduleType}
          />
        ),
      )}
    </ul>
  );

  return (
    <>
      <div className="flex flex-col overflow-hidden rounded-lg border-[0.5px] border-[#3C3C434A] bg-white">
        <div className="border-b border-[#3C3C434A] bg-[#F9FAFB] px-4 py-3">
          <h3 className="text-lg font-medium leading-[28px] text-[#111827]">
            {title}
          </h3>
        </div>

        <div className="flex flex-1 flex-col gap-2 bg-white p-4">
          {isCompletelyEmpty ? (
            <p className="text-xs leading-[18px] text-[#374151]">
              {descriptionLine}
            </p>
          ) : (
            <div className="flex min-w-0 flex-col gap-3">
              {unarchivedFields.length > 0 &&
                (canReorder ? (
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCorners}
                    modifiers={[restrictToVerticalAxis]}
                    autoScroll={{
                      acceleration: 14,
                      threshold: { x: 0.12, y: 0.12 },
                      layoutShiftCompensation: true,
                    }}
                    onDragStart={handleDragStart}
                    onDragEnd={handleDragEnd}
                    onDragCancel={handleDragCancel}
                  >
                    <SortableContext
                      items={sortableIds}
                      strategy={verticalListSortingStrategy}
                      disabled={reorderDisabled}
                    >
                      {unarchivedList}
                    </SortableContext>
                    <DragOverlay dropAnimation={null}>
                      {activeDragField ? (
                        <div
                          className="pointer-events-none box-border cursor-grabbing shadow-lg"
                          style={{
                            width:
                              dragOverlayWidth != null
                                ? dragOverlayWidth
                                : undefined,
                          }}
                        >
                          <FieldListRow
                            f={activeDragField}
                            isArchived={false}
                            formatMessage={formatMessage}
                            isRTL={isRTL}
                            onRequestRemove={openRemoveConfirm}
                            onRequestArchive={openArchiveConfirm}
                            onUnarchiveField={onUnarchiveField}
                            onUpdateField={onUpdateField}
                            moduleType={moduleType}
                          />
                        </div>
                      ) : null}
                    </DragOverlay>
                  </DndContext>
                ) : (
                  unarchivedList
                ))}

              {archivedFields.length > 0 && (
                <div className="flex min-w-0 flex-col gap-1.5">
                  <button
                    type="button"
                    className="flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-md py-1 text-start text-xs font-semibold text-[#6B7280] transition hover:bg-[#F3F4F6] hover:text-[#374151]"
                    onClick={() => setArchivedSectionOpen((o) => !o)}
                    aria-expanded={archivedSectionOpen}
                    aria-controls={archivedListDomId}
                  >
                    <FiChevronDown
                      className={`h-4 w-4 shrink-0 text-[#6B7280] transition-transform ${archivedSectionOpen ? "" : isRTL ? "rotate-90" : "-rotate-90"}`}
                      aria-hidden
                    />
                    <span className="min-w-0">
                      {formatMessage(
                        { id: "settings.customFields.archivedSectionCount" },
                        { count: archivedFields.length },
                      )}
                    </span>
                    <span className="sr-only">
                      {archivedSectionOpen
                        ? formatMessage({
                            id: "settings.customFields.collapseArchivedSection",
                          })
                        : formatMessage({
                            id: "settings.customFields.expandArchivedSection",
                          })}
                    </span>
                  </button>
                  {archivedSectionOpen && (
                    <ul
                      id={archivedListDomId}
                      className="m-0 flex list-none flex-col p-0"
                      aria-label={formatMessage({
                        id: "settings.customFields.archivedList",
                      })}
                    >
                      {archivedFields.map((f) => (
                        <FieldListRow
                          key={f.id}
                          f={f}
                          moduleType={moduleType}
                          isArchived
                          formatMessage={formatMessage}
                          isRTL={isRTL}
                          onRequestRemove={openRemoveConfirm}
                          onRequestArchive={openArchiveConfirm}
                          onUnarchiveField={onUnarchiveField}
                          onUpdateField={onUpdateField}
                        />
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="bg-white">
            <button
              type="button"
              onClick={onAddField}
              className="h-[36px] inline-flex w-full min-w-0 cursor-pointer items-center justify-center gap-1 rounded-md border border-[#D1D5DB] bg-white px-3 py-[6px] text-sm font-medium text-[#374151] transition hover:border-[#9CA3AF] hover:bg-[#F9FAFB] sm:inline-flex sm:w-auto"
            >
              <div className="flex items-center gap-2">
                <FiPlus className="h-4 w-4 text-[#0D2B46]" />
                <span className="text-sm font-medium text-[#374151]">
                  {formatMessage({
                    id: "settings.customFields.addFieldWithPlus",
                  })}
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>
      <DeleteConfirmationModal
        isOpen={archiveTarget != null}
        title={formatMessage({
          id: "settings.customFields.archiveConfirmTitle",
        })}
        message={
          archiveTarget
            ? formatMessage(
                { id: "settings.customFields.archiveConfirmMessage" },
                { name: archiveTarget.title },
              )
            : undefined
        }
        cancelLabel={formatMessage({ id: "settings.cancel" })}
        confirmLabel={formatMessage({ id: "client.list.archive" })}
        onClose={() => setArchiveTarget(null)}
        onConfirm={() => {
          if (archiveTarget) {
            onArchiveField(archiveTarget.id);
          }
          setArchiveTarget(null);
        }}
      />
      <DeleteConfirmationModal
        isOpen={removeTarget != null}
        title={formatMessage({
          id: "settings.customFields.removeConfirmTitle",
        })}
        message={
          removeTarget
            ? formatMessage(
                { id: "settings.customFields.removeConfirmMessage" },
                { name: removeTarget.title },
              )
            : undefined
        }
        cancelLabel={formatMessage({ id: "settings.cancel" })}
        confirmLabel={formatMessage({ id: "settings.customFields.remove" })}
        onClose={() => setRemoveTarget(null)}
        onConfirm={() => {
          if (removeTarget) {
            onRemoveField(removeTarget.id);
          }
          setRemoveTarget(null);
        }}
      />
    </>
  );
}
