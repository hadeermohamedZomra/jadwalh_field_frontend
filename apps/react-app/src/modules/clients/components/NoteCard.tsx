import { useState, useRef, useEffect } from "react";
import { useIntl } from "react-intl";
import { HiOutlineUser, HiOutlineEllipsisHorizontal } from "react-icons/hi2";
import type { Note } from "../types";

export interface NoteCardProps {
    note: Note;
    onEdit: (note: Note) => void;
    onDelete: (id: string) => void;
}

export function NoteCard({ note, onEdit, onDelete }: NoteCardProps) {
    const intl = useIntl();
    const contentRef = useRef<HTMLParagraphElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const [isOverflowing, setIsOverflowing] = useState(false);
    const [showMenu, setShowMenu] = useState(false);

    useEffect(() => {
        const el = contentRef.current;
        if (el) {
            setIsOverflowing(el.scrollHeight > el.clientHeight);
        }
    }, [note.content]);

    useEffect(() => {
        if (!showMenu) return;
        const handleClickOutside = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setShowMenu(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [showMenu]);

    const authorName = `${note.authorFirstName} ${note.authorLastName}`;
    const formattedDate = intl.formatDate(note.createdAt, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });

    return (
        <div className="px-4 py-3 bg-[#F9FAFB] rounded-lg border-[0.5px] border-[#3C3C434A]">
            {/* Header row — matches ContactCard layout */}
            <div className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                        {note.authorAvatar ? (
                            <img
                                src={note.authorAvatar}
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

                {/* Ellipsis menu */}
                <div className="relative shrink-0" ref={menuRef}>
                    <button
                        type="button"
                        onClick={() => setShowMenu((prev) => !prev)}
                        className="p-1 rounded-md text-[#6B7280] hover:text-[#111827] hover:bg-gray-100 transition-colors bg-transparent border-none cursor-pointer"
                        aria-label="More options"
                    >
                        <HiOutlineEllipsisHorizontal className="w-5 h-5" />
                    </button>
                    {showMenu && (
                        <div className="absolute end-0 top-full mt-1 w-32 bg-white border border-[#E5E7EB] rounded-lg shadow-lg z-10 py-1">
                            <button
                                type="button"
                                onClick={() => {
                                    onEdit(note);
                                    setShowMenu(false);
                                }}
                                className="w-full text-start px-3 py-1.5 text-sm text-[#374151] hover:bg-gray-50 bg-transparent border-none cursor-pointer"
                            >
                                {intl.formatMessage({
                                    id: "client.details.notes.edit",
                                })}
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    onDelete(note.id);
                                    setShowMenu(false);
                                }}
                                className="w-full text-start px-3 py-1.5 text-sm text-red-500 hover:bg-red-50 bg-transparent border-none cursor-pointer"
                            >
                                {intl.formatMessage({
                                    id: "client.details.notes.delete",
                                })}
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Content */}
            <p
                ref={contentRef}
                className="text-sm text-[#374151] leading-relaxed line-clamp-2 mt-0.5"
            >
                {note.content}
            </p>
            {isOverflowing && (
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
                    {note.images.map((img) => (
                        <img
                            key={img.id}
                            src={img.url}
                            alt={img.name}
                            className="w-16 h-16 object-cover rounded-md border border-[#E5E7EB]"
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
