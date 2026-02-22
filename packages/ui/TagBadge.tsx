import { HiXMark } from "react-icons/hi2";
import clsx from "clsx";

export type TagBadgeSize = "sm" | "md";

export type TagBadgeProps = {
    /** Text label displayed inside the tag. */
    label: string;
    /**
     * Controls the overall size of the badge.
     * - `sm` — compact, suits dense lists or inline text.
     * - `md` — default, general-purpose use.
     * @default "md"
     */
    size?: TagBadgeSize;
    /** Called when the remove (×) button is clicked. Omit to hide the button. */
    onRemove?: () => void;
    /** Additional Tailwind classes merged onto the root element. */
    className?: string;
};

const sizeConfig: Record<
    TagBadgeSize,
    {
        height: string;
        text: string;
        pl: string;
        pr: string;
        notchLeft: string;
        notchSize: string;
        clipOffset: string;
        iconSize: string;
    }
> = {
    sm: {
        height: "h-5",
        text: "text-[10px]",
        pl: "pl-4",
        pr: "pr-1.5",
        notchLeft: "left-[5px]",
        notchSize: "w-1 h-1",
        clipOffset: "10px",
        iconSize: "w-3 h-3",
    },
    md: {
        height: "h-7",
        text: "text-xs",
        pl: "pl-5",
        pr: "pr-2",
        notchLeft: "left-[7px]",
        notchSize: "w-1.5 h-1.5",
        clipOffset: "12px",
        iconSize: "w-3 h-3",
    },
};

/**
 * Decorative tag / label badge with an arrow-left notch and an optional remove button.
 *
 * @example
 * // Static tag
 * <TagBadge label="React" />
 *
 * // Removable tag, small size
 * <TagBadge label="TypeScript" size="sm" onRemove={() => removeTag("TypeScript")} />
 */
export function TagBadge({
    label,
    size = "md",
    onRemove,
    className,
}: TagBadgeProps) {
    const cfg = sizeConfig[size];

    return (
        <div
            className={clsx(
                "group relative inline-flex items-center font-medium transition-colors",
                "bg-[#dfddd2] text-gray-700",
                "hover:bg-[#d6d4c8]",
                cfg.height,
                cfg.text,
                cfg.pl,
                cfg.pr,
                className,
            )}
            style={{
                clipPath: `polygon(${cfg.clipOffset} 0%, 100% 0%, 100% 100%, ${cfg.clipOffset} 100%, 0% 50%)`,
            }}
        >
            {/* notch dot */}
            <span
                className={clsx(
                    "absolute top-1/2 -translate-y-1/2 rounded-full bg-white",
                    cfg.notchLeft,
                    cfg.notchSize,
                )}
            />

            <span className="whitespace-nowrap">{label}</span>

            {onRemove && (
                <span className="inline-flex overflow-hidden max-w-0 group-hover:max-w-[24px] transition-[max-width] duration-150 ease-in-out">
                    <button
                        type="button"
                        onClick={onRemove}
                        className="ml-1 shrink-0 flex items-center justify-center rounded-full p-0.5 text-[#4F46E5] hover:text-[#3730A3] hover:cursor-pointer transition-all ease-in-out"
                        aria-label={`Remove ${label}`}
                    >
                        <HiXMark className={cfg.iconSize} />
                    </button>
                </span>
            )}
        </div>
    );
}
