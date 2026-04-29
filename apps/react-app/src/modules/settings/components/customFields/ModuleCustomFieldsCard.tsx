import { useLayoutEffect, useRef, useState } from "react";
import { useIntl } from "react-intl";
import type { IntlShape } from "react-intl";
import { FiMoreHorizontal, FiPlus } from "react-icons/fi";
import { RxDragHandleDots2 } from "react-icons/rx";
import { Sortable } from "@syncfusion/ej2-lists";
import type { DropEventArgs } from "@syncfusion/ej2-lists";
import { DeleteConfirmationModal, DropdownMenu } from "@jadwalh-field/ui";
import type { CustomField } from "./types";
import { getCustomFieldDefaultLabel } from "./getCustomFieldDefaultLabel";

export interface ModuleCustomFieldsCardProps {
  title: string;
  descriptionLine: string;
  unarchivedFields: CustomField[];
  archivedFields: CustomField[];
  onAddField: () => void;
  onRemoveField: (fieldId: string) => void;
  onArchiveField: (fieldId: string) => void;
  onUnarchiveField: (fieldId: string) => void;
  onUpdateField: (fieldId: string) => void;
  /** Called when the user reorders items in the unarchived list (Syncfusion Sortable). */
  onFieldsReorder?: (fromIndex: number, toIndex: number) => void;
}

function FieldListRow({
  f,
  isArchived,
  formatMessage,
  isRTL,
  onRemoveField,
  onRequestArchive,
  onUnarchiveField,
  onUpdateField,
}: {
  f: CustomField;
  isArchived: boolean;
  formatMessage: IntlShape["formatMessage"];
  isRTL: boolean;
  onRemoveField: (id: string) => void;
  onRequestArchive: (id: string) => void;
  onUnarchiveField: (id: string) => void;
  onUpdateField: (id: string) => void;
}) {
  const defaultLine = getCustomFieldDefaultLabel(f, formatMessage);
  return (
    <li
      className={
        isArchived
          ? "mt-2 flex min-h-[40px] min-w-0 list-none items-center gap-2 rounded-lg border border-dashed border-[#D1D5DB] bg-[#FAFAFA] py-1 pl-1 pr-2 sm:gap-3 sm:pl-2 sm:pr-4 first:mt-0"
          : "e-sort-item mt-2 flex min-h-[40px] min-w-0 list-none cursor-grab select-none items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] py-1 pl-1 pr-2 sm:gap-3 sm:pl-2 sm:pr-4 first:mt-0 active:cursor-grabbing [touch-action:none]"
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
      <div className="flex min-w-0 flex-1 items-center justify-start gap-3">
        <p
          className="cursor-pointer min-w-0 shrink truncate text-xs font-medium text-[#111827] w-[220px]"
          onClick={() => onUpdateField(f.id!)}
        >
          {f.title}
        </p>
        <div className="flex items-center justify-between gap-3 w-full">
          <p className="shrink-0 min-w-0 break-words text-end text-xs text-[#374151] sm:max-w-[55%] sm:truncate">
            {defaultLine}
          </p>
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
                        onRemoveField(f.id!);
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
        </div>
      </div>
    </li>
  );
}

export function ModuleCustomFieldsCard({
  title,
  descriptionLine,
  unarchivedFields,
  archivedFields,
  onAddField,
  onRemoveField,
  onFieldsReorder,
  onArchiveField,
  onUnarchiveField,
  onUpdateField,
}: ModuleCustomFieldsCardProps) {
  const { formatMessage, locale } = useIntl();
  const isRTL = locale === "ar";
  const isCompletelyEmpty =
    unarchivedFields.length === 0 && archivedFields.length === 0;
  const listRef = useRef<HTMLUListElement>(null);
  const onFieldsReorderRef = useRef(onFieldsReorder);
  onFieldsReorderRef.current = onFieldsReorder;
  const canReorder = Boolean(onFieldsReorder);
  const [archiveTarget, setArchiveTarget] = useState<{
    id: string;
    title: string;
  } | null>(null);

  const openArchiveConfirm = (fieldId: string) => {
    const f = unarchivedFields.find((x) => x.id === fieldId);
    setArchiveTarget({ id: fieldId, title: f?.title ?? "" });
  };

  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el || !canReorder || unarchivedFields.length === 0) {
      return;
    }

    const sortable = new Sortable(el, {
      placeHolder: () => {
        const ph = document.createElement("li");
        ph.className =
          "min-h-[40px] list-none rounded-lg border-2 border-dashed border-[#D1D5DB] bg-[#F3F4F6]";
        return ph;
      },
      drop: (e: DropEventArgs) => {
        if (e.previousIndex === e.currentIndex) return;
        onFieldsReorderRef.current?.(e.previousIndex, e.currentIndex);
      },
    });
    return () => {
      sortable.destroy();
    };
  }, [canReorder, unarchivedFields.length]);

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
            {unarchivedFields.length > 0 && (
              <ul
                ref={listRef}
                className="m-0 flex list-none flex-col p-0"
                aria-label={formatMessage({
                  id: "settings.customFields.unarchivedList",
                })}
              >
                {unarchivedFields.map((f) => (
                  <FieldListRow
                    key={f.id}
                    f={f}
                    isArchived={false}
                    formatMessage={formatMessage}
                    isRTL={isRTL}
                    onRemoveField={onRemoveField}
                    onRequestArchive={openArchiveConfirm}
                    onUnarchiveField={onUnarchiveField}
                    onUpdateField={onUpdateField}
                  />
                ))}
              </ul>
            )}

            {archivedFields.length > 0 && (
              <div className="flex min-w-0 flex-col gap-1.5">
                <h4 className="m-0 text-xs font-semibold text-[#6B7280]">
                  {formatMessage({
                    id: "settings.customFields.archivedSection",
                  })}
                </h4>
                <ul
                  className="m-0 flex list-none flex-col p-0"
                  aria-label={formatMessage({
                    id: "settings.customFields.archivedList",
                  })}
                >
                  {archivedFields.map((f) => (
                    <FieldListRow
                      key={f.id}
                      f={f}
                      isArchived
                      formatMessage={formatMessage}
                      isRTL={isRTL}
                      onRemoveField={onRemoveField}
                      onRequestArchive={openArchiveConfirm}
                      onUnarchiveField={onUnarchiveField}
                      onUpdateField={onUpdateField}
                    />
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        <div className="bg-white">
          <button
            type="button"
            onClick={onAddField}
            className="inline-flex w-full min-w-0 cursor-pointer items-center justify-center gap-1 rounded-md border border-[#D1D5DB] bg-white px-3 py-[6px] text-sm font-medium text-[#374151] transition hover:border-[#9CA3AF] hover:bg-[#F9FAFB] sm:inline-flex sm:w-auto"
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
      title={formatMessage({ id: "settings.customFields.archiveConfirmTitle" })}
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
    </>
  );
}
