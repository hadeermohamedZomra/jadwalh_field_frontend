import { useRef, useEffect, useState, useMemo } from "react";
import { useIntl } from "react-intl";
import { useSelector } from "react-redux";
import {
  HiOutlineUser,
  HiOutlineEllipsisHorizontal,
  HiOutlinePencilSquare,
  HiOutlineXCircle,
} from "react-icons/hi2";
import { DropdownMenu } from "@jadwalh-field/ui";
import { getProfileData } from "@/store/profile.slice";
import type { Note } from "./types";
import { ImageLightbox } from "./ImageLightbox";
import { AttachmentTypeBadge, isAttachmentImage } from "@/components/shared/AttachmentTypeBadge";

export interface NoteCardProps {
  note: Note;
  onEdit?: (note: Note) => void;
  onDelete?: (id: string) => void;
}

export function NoteCard({ note, onEdit, onDelete }: NoteCardProps) {
  const intl = useIntl();
  const profile = useSelector(getProfileData);
  const contentRef = useRef<HTMLParagraphElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const avatarUrl = profile?.image_url || undefined;

  useEffect(() => {
    const el = contentRef.current;
    if (el) {
      setIsOverflowing(el.scrollHeight > el.clientHeight);
    }
  }, [note.content]);

  const authorName = `${note.authorFirstName} ${note.authorLastName}`;
  const formattedDate = intl.formatDate(note.createdAt, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    numberingSystem: "latn",
  });
  const showActions = onEdit != null || onDelete != null;

  const displayAttachments = note.images ?? [];
  const imageAttachments = useMemo(
    () => displayAttachments.filter((a) => isAttachmentImage(a.name, a.url)),
    [displayAttachments],
  );

  return (
    <div className="px-4 py-3 bg-[#F9FAFB] rounded-lg border-[0.5px] border-[#3C3C434A]">
      {/* Header row */}
      <div className="flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={authorName}
                className="w-4 h-4 rounded-full object-cover shrink-0"
              />
            ) : (
              <HiOutlineUser className="w-4 h-4 text-[#6B7280] shrink-0" />
            )}
            <p className="text-sm text-[#6B7280] truncate">{authorName}</p>
          </div>
          <p className="text-[10px] text-[#6B7280] mt-0.5">{formattedDate}</p>
        </div>

        {showActions && (
          <DropdownMenu
            width={148}
            trigger={
              <button
                type="button"
                className="p-1 rounded-lg text-[#6B7280] hover:text-[#111827] hover:bg-gray-100 transition-colors bg-transparent border-none cursor-pointer"
                aria-label="More options"
              >
                <HiOutlineEllipsisHorizontal className="w-5 h-5" />
              </button>
            }
          >
            {(close) => (
              <>
                {onEdit != null && (
                  <button
                    type="button"
                    onClick={() => {
                      onEdit(note);
                      close();
                    }}
                    className="flex w-full items-center justify-start gap-2 px-3 py-1.5 text-sm text-[#374151] hover:bg-gray-50 bg-transparent border-none cursor-pointer"
                  >
                    <HiOutlinePencilSquare
                      className="h-4 w-4 shrink-0 text-[#374151]"
                      aria-hidden
                    />
                    {intl.formatMessage({ id: "client.details.notes.edit" })}
                  </button>
                )}
                {onDelete != null && (
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(note.id);
                      close();
                    }}
                    className="flex w-full items-center justify-start gap-2 px-3 py-1.5 text-sm text-[#374151] bg-transparent border-none cursor-pointer hover:bg-gray-50"
                  >
                    <HiOutlineXCircle
                      className="h-4 w-4 shrink-0 text-[#374151]"
                      aria-hidden
                    />
                    {intl.formatMessage({ id: "client.details.notes.delete" })}
                  </button>
                )}
              </>
            )}
          </DropdownMenu>
        )}
      </div>

      {/* Content */}
      <p
        ref={contentRef}
        className="text-sm text-[#374151] leading-relaxed line-clamp-2 mt-0.5"
      >
        {note.content}
      </p>
      {isOverflowing && onEdit != null && (
        <button
          type="button"
          onClick={() => onEdit(note)}
          className="text-xs text-[#4F46E5] hover:underline bg-transparent border-none cursor-pointer p-0 mt-0.5"
        >
          {intl.formatMessage({ id: "client.details.notes.seeMore" })}
        </button>
      )}

      {/* Attachments: images (lightbox) vs PDF / Excel (badge + open in new tab) */}
      {displayAttachments.length > 0 && (
        <div className="flex gap-2 mt-3 flex-wrap">
          {displayAttachments.map((att) => {
            const title = att.name?.trim() || undefined;
            if (isAttachmentImage(att.name, att.url)) {
              const idx = imageAttachments.findIndex((x) => x.id === att.id);
              return (
                <button
                  key={att.id}
                  type="button"
                  title={title}
                  onClick={() => setLightboxIndex(idx >= 0 ? idx : 0)}
                  className="p-0 border-none bg-transparent cursor-zoom-in rounded-lg overflow-hidden shrink-0"
                >
                  <img
                    src={att.url}
                    alt=""
                    className="w-16 h-16 object-cover rounded-md border border-[#E5E7EB]"
                  />
                </button>
              );
            }
            return (
              <a
                key={att.id}
                href={att.url}
                target="_blank"
                rel="noopener noreferrer"
                title={title}
                className="shrink-0 w-16 h-16 rounded-md overflow-hidden block transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#060606]"
              >
                <AttachmentTypeBadge
                  fileName={att.name}
                  className="size-full min-h-0 min-w-0 rounded-md text-[10px]"
                />
              </a>
            );
          })}
        </div>
      )}

      {lightboxIndex !== null && imageAttachments.length > 0 && (
        <ImageLightbox
          images={imageAttachments}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onChange={setLightboxIndex}
        />
      )}
    </div>
  );
}
