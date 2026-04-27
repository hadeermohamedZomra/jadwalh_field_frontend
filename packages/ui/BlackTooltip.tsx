import {
  type FocusEvent,
  type ReactElement,
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useState,
} from "react";

function chainFocusEvent<E extends { stopPropagation?(): void }>(
  a: ((e: E) => void) | undefined,
  b: (e: E) => void
) {
  return (e: E) => {
    a?.(e);
    b(e);
  };
}

export interface BlackTooltipProps {
  text: string;
  /** `className` for the outer positioning wrapper (e.g. `shrink-0 h-5 w-5`). */
  className?: string;
  children: ReactElement;
}

/**
 * Native-title-style hover/focus hint: dark pill above the trigger (non-touch: pointer; keyboard: focus).
 */
export function BlackTooltip({ text, className = "", children }: BlackTooltipProps) {
  if (!isValidElement(children)) {
    throw new Error("BlackTooltip expects a single React element child");
  }

  const [open, setOpen] = useState(false);
  const tooltipId = useId();
  const childProps = children.props as {
    "aria-describedby"?: string;
    onFocus?: (e: FocusEvent<HTMLElement>) => void;
    onBlur?: (e: FocusEvent<HTMLElement>) => void;
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const child = cloneElement(children, {
    "aria-describedby": open ? tooltipId : childProps["aria-describedby"],
    onFocus: chainFocusEvent(childProps.onFocus, () => {
      setOpen(true);
    }),
    onBlur: chainFocusEvent(childProps.onBlur, (e) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
        setOpen(false);
      }
    }),
  } as never);

  return (
    <span
      className={`relative inline-flex ${className}`.trim()}
      onPointerEnter={(e) => {
        if (e.pointerType !== "touch") setOpen(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== "touch") setOpen(false);
      }}
    >
      {child}
      <span
        id={tooltipId}
        role="tooltip"
        aria-hidden={!open}
        className={
          "pointer-events-none absolute bottom-full left-1/2 z-50 mb-1.5 -translate-x-1/2 " +
          "whitespace-nowrap rounded-md bg-neutral-900 px-2 py-1 text-xs font-medium text-white " +
          "shadow-sm transition-opacity " +
          (open ? "opacity-100" : "opacity-0")
        }
      >
        {text}
      </span>
    </span>
  );
}
