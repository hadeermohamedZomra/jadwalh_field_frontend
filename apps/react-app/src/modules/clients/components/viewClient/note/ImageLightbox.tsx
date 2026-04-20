import { useEffect } from "react";
import { createPortal } from "react-dom";
import { HiXMark, HiChevronLeft, HiChevronRight } from "react-icons/hi2";

interface ImageLightboxProps {
    images: Array<{ url: string }>;
    index: number;
    onClose: () => void;
    onChange: (index: number) => void;
}

export function ImageLightbox({ images, index, onClose, onChange }: ImageLightboxProps) {
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") { onClose(); return; }
            if (e.key === "ArrowLeft" && index > 0) onChange(index - 1);
            if (e.key === "ArrowRight" && index < images.length - 1) onChange(index + 1);
        };
        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [index, images.length, onClose, onChange]);

    const image = images[index];
    if (!image) return null;

    return createPortal(
        <div
            className="fixed inset-0 z-[1000001] flex items-center justify-center bg-black/90"
            onClick={onClose}
        >
            <button
                type="button"
                onClick={onClose}
                className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer border-none"
                aria-label="Close"
            >
                <HiXMark className="h-4 w-4" />
            </button>

            {images.length > 1 && index > 0 && (
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onChange(index - 1); }}
                    className="absolute left-4 w-9 h-9 flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer border-none"
                    aria-label="Previous"
                >
                    <HiChevronLeft className="w-5 h-5" />
                </button>
            )}

            {images.length > 1 && index < images.length - 1 && (
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onChange(index + 1); }}
                    className="absolute right-4 w-9 h-9 flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer border-none"
                    aria-label="Next"
                >
                    <HiChevronRight className="w-5 h-5" />
                </button>
            )}

            <img
                src={image.url}
                alt=""
                className="max-w-[90vw] max-h-[90vh] object-contain rounded-md"
                onClick={(e) => e.stopPropagation()}
            />

            {images.length > 1 && (
                <p className="absolute bottom-4 text-white/70 text-sm select-none">
                    {index + 1} / {images.length}
                </p>
            )}
        </div>,
        document.body,
    );
}
