import { HiXMark } from "react-icons/hi2";
import clsx from "clsx";

export type TagBadgeProps = {
    /** Text label displayed inside the tag. */
    label: string;
    /** Called when the remove (×) button is clicked. Omit to hide the button. */
    onRemove?: () => void;
    /** Additional Tailwind classes merged onto the root element. */
    className?: string;
};

const clipOffset = "10px";

/**
 * Decorative tag / label badge with a notch that flips for RTL, and an optional remove button.
 *
 * @example
 * // Static tag
 * <TagBadge label="React" />
 *
 * // Removable tag
 * <TagBadge label="TypeScript" onRemove={() => removeTag("TypeScript")} />
 */
export function TagBadge({ label, onRemove, className }: TagBadgeProps) {
    return (
        <>
            <style>{`
                .tag-badge-root { clip-path: polygon(${clipOffset} 0%, 100% 0%, 100% 100%, ${clipOffset} 100%, 0% 50%); }
                [dir=rtl] .tag-badge-root { clip-path: polygon(0% 0%, calc(100% - ${clipOffset}) 0%, 100% 50%, calc(100% - ${clipOffset}) 100%, 0% 100%); }
            `}</style>
            <div
                className={clsx(
                    "tag-badge-root group relative inline-flex items-center font-medium transition-colors",
                    "h-5 text-[10px] ps-4 pe-1.5",
                    "bg-[#dfddd2] text-gray-700",
                    "hover:bg-[#d6d4c8]",
                    className,
                )}
            >
                {/* notch dot — left in LTR, right in RTL */}
                <span
                    className="absolute top-1/2 -translate-y-1/2 rounded-full bg-white w-1 h-1 left-[5px] rtl:left-auto rtl:right-[5px]"
                />

                <span className="whitespace-nowrap">{label}</span>

                {onRemove && (
                    <span className="inline-flex overflow-hidden max-w-0 group-hover:max-w-[24px] transition-[max-width] duration-150 ease-in-out">
                        <button
                            type="button"
                            onClick={onRemove}
                            className="ms-1 shrink-0 flex items-center justify-center rounded-full p-0.5 text-[#4F46E5] hover:text-[#3730A3] hover:cursor-pointer transition-all ease-in-out"
                            aria-label={`Remove ${label}`}
                        >
                            <HiXMark className="w-3 h-3" />
                        </button>
                    </span>
                )}
            </div>
        </>
    );
}
