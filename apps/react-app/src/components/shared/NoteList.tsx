import { type ReactNode } from "react";
import { FiPlus } from "react-icons/fi";
import {
  HiOutlineDocumentPlus,
  HiOutlineEllipsisHorizontal,
} from "react-icons/hi2";
import { DropdownMenu, SyncfusionButton } from "@jadwalh-field/ui";
import { AttachmentTypeBadge, isAttachmentImage } from "./AttachmentTypeBadge";

// ─── Types ─────────────────────────────────────────────────────────────────

export interface NoteListImage {
  id: string;
  url: string;
  name?: string;
}

export interface NoteListItem {
  id: string;
  content: string;
  images?: NoteListImage[];
  /** Optional line below content (e.g. "Author · Date" for client notes) */
  subtitle?: string;
}

export interface NoteListProps {
  notes: NoteListItem[];
  title: string;
  /** Optional class for the outer container (e.g. width) */
  containerClassName?: string;
  /** Message when notes list is empty */
  emptyMessage?: string;
  /** Optional icon for empty state; defaults to document-with-plus at 24px */
  emptyIcon?: ReactNode;
  addButtonLabel: string;
  /** Label for the add button in empty state; defaults to addButtonLabel */
  addButtonLabelEmpty?: string;
  onAddNote: () => void;
  onEditNote?: (note: NoteListItem) => void;
  onDeleteNote?: (id: string) => void;
  editLabel?: string;
  deleteLabel?: string;
}

// ─── NoteList ───────────────────────────────────────────────────────────────

export function NoteList({
  notes,
  title,
  containerClassName = "",
  emptyMessage,
  emptyIcon,
  addButtonLabel,
  addButtonLabelEmpty,
  onAddNote,
  onEditNote,
  onDeleteNote,
  editLabel,
  deleteLabel,
}: NoteListProps) {
  const showActions =
    (onEditNote != null || onDeleteNote != null) &&
    (editLabel != null || deleteLabel != null);
  const emptyLabel = addButtonLabelEmpty ?? addButtonLabel;
  const EmptyIcon = emptyIcon ?? (
    <HiOutlineDocumentPlus
      className="w-6 h-6 text-[var(--color-text-muted)]"
      aria-hidden
    />
  );

  return (
    <div
      className={`bg-white rounded-lg border-[0.5px] border-[#3C3C434A] ${containerClassName}`.trim()}
    >
      <div className="flex items-center px-4 md:px-6 gap-4 rounded-t-lg bg-[var(--color-bg-input)] border-b-[0.5px] border-[var(--color-border-subtle)]">
        <h2 className="py-3 text-lg font-medium leading-7 text-[var(--color-text-primary)]">
          {title}
        </h2>
      </div>

      {notes.length === 0 ? (
        <div className="flex min-h-[140px] flex-col items-center justify-center gap-3 p-6">
          {EmptyIcon}
          {emptyMessage != null && (
            <p className="text-center text-sm text-[#000000] max-w-sm">
              {emptyMessage}
            </p>
          )}
          <SyncfusionButton
            type="button"
            variant="primary"
            className="min-w-[118px] rounded-lg border border-[#4F46E5]"
            onClick={onAddNote}
          >
            <span className="flex items-center justify-center gap-[8px]">
              <FiPlus size={20} className="block shrink-0 text-current" />
              {emptyLabel}
            </span>
          </SyncfusionButton>
        </div>
      ) : (
        <div className="flex flex-col gap-4 p-6">
          <ul className="flex flex-col gap-3 list-none m-0 p-0">
            {notes.map((note) => (
              <li
                key={note.id}
                className="flex items-start justify-between gap-3 p-4 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] shadow-sm"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] leading-[18px] text-[#374151]">
                    {note.content}
                  </p>
                  {note.subtitle != null && note.subtitle !== "" && (
                    <p className="text-[10px] text-[#6B7280] mt-0.5">
                      {note.subtitle}
                    </p>
                  )}
                  {note.images != null && note.images.length > 0 && (
                    <div className="flex gap-2 mt-3 flex-wrap">
                      {note.images.map((img) => {
                        const fileName =
                          img.name?.trim() ||
                          img.url.split("/").pop()?.split("?")[0] ||
                          "file";
                        const showImage =
                          (img.url.startsWith("blob:") ||
                            img.url.startsWith("http")) &&
                          isAttachmentImage(fileName, img.url);
                        if (showImage) {
                          return (
                            <div
                              key={img.id}
                              className="shrink-0 overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#F3F4F6]"
                            >
                              <img
                                src={img.url}
                                alt={img.name ?? ""}
                                className="h-[80px] w-[80px] object-cover"
                                width={80}
                                height={80}
                              />
                            </div>
                          );
                        }
                        return (
                          <a
                            key={img.id}
                            href={img.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={img.name}
                            className="block size-[80px] shrink-0 overflow-hidden rounded-lg transition-opacity hover:opacity-90"
                          >
                            <AttachmentTypeBadge
                              fileName={fileName}
                              className="size-full min-h-0 min-w-0 rounded-lg text-xs"
                            />
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>
                <div className="relative flex-shrink-0">
                  {showActions ? (
                    <DropdownMenu
                      width={128}
                      trigger={
                        <button
                          type="button"
                          className="p-1.5 rounded hover:bg-[#E5E7EB] text-[var(--color-text-secondary)] bg-transparent border-none cursor-pointer"
                          aria-label="More options"
                        >
                          <HiOutlineEllipsisHorizontal className="w-5 h-5" />
                        </button>
                      }
                    >
                      {(close) => (
                        <>
                          {onEditNote != null && editLabel != null && (
                            <button
                              type="button"
                              onClick={() => {
                                onEditNote(note);
                                close();
                              }}
                              className="w-full text-start px-3 py-1.5 text-sm text-[#374151] hover:bg-gray-50 bg-transparent border-none cursor-pointer"
                            >
                              {editLabel}
                            </button>
                          )}
                          {onDeleteNote != null && deleteLabel != null && (
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteNote(note.id);
                                close();
                              }}
                              className="w-full text-start px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 bg-transparent border-none cursor-pointer"
                            >
                              {deleteLabel}
                            </button>
                          )}
                        </>
                      )}
                    </DropdownMenu>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
          <SyncfusionButton
            type="button"
            variant="outline"
            onClick={onAddNote}
            className="inline-block w-max min-w-[149px]"
          >
            <span className="flex items-center gap-[8px]">
              <FiPlus size={20} className="block shrink-0 text-current" />
              {addButtonLabel}
            </span>
          </SyncfusionButton>
        </div>
      )}
    </div>
  );
}
