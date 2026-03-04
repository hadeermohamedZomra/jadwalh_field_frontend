import { useRef, useEffect, useState } from "react";
import { useIntl } from "react-intl";
import { useSelector } from "react-redux";
import { HiOutlineUser, HiOutlineEllipsisHorizontal } from "react-icons/hi2";
import { DropdownMenu } from "@jadwalh-field/ui";
import { getProfileData } from "@/store/profile.slice";
import type { Note } from "../types";
import { ImageLightbox } from "./ImageLightbox";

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
    });
    const showActions = onEdit != null || onDelete != null;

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
                        <p className="text-sm text-[#6B7280] truncate">
                            {authorName}
                        </p>
                    </div>
                    <p className="text-[10px] text-[#6B7280] mt-0.5">
                        {formattedDate}
                    </p>
                </div>

                {showActions && (
                    <DropdownMenu
                        width={128}
                        trigger={
                            <button
                                type="button"
                                className="p-1 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-gray-100 transition-colors bg-transparent border-none cursor-pointer"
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
                                        onClick={() => { onEdit(note); close(); }}
                                        className="w-full text-start px-3 py-1.5 text-sm text-[#374151] hover:bg-gray-50 bg-transparent border-none cursor-pointer"
                                    >
                                        {intl.formatMessage({ id: "client.details.notes.edit" })}
                                    </button>
                                )}
                                {onDelete != null && (
                                    <button
                                        type="button"
                                        onClick={() => { onDelete(note.id); close(); }}
                                        className="w-full text-start px-3 py-1.5 text-sm text-[#374151]  bg-transparent border-none cursor-pointer"
                                    >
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

            {/* Image thumbnails */}
            {note.images && note.images.length > 0 && (
                <div className="flex gap-2 mt-3 flex-wrap">
                    {note.images.map((img, i) => (
                        <button
                            key={img.id}
                            type="button"
                            onClick={() => setLightboxIndex(i)}
                            className="p-0 border-none bg-transparent cursor-zoom-in rounded-md overflow-hidden shrink-0"
                        >
                            <img
                                src={img.url}
                                alt=""
                                className="w-16 h-16 object-cover rounded-md border border-[#E5E7EB]"
                            />
                        </button>
                    ))}
                </div>
            )}

            {lightboxIndex !== null && note.images && (
                <ImageLightbox
                    images={note.images}
                    index={lightboxIndex}
                    onClose={() => setLightboxIndex(null)}
                    onChange={setLightboxIndex}
                />
            )}
        </div>
    );
}
