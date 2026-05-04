import { createPortal } from "react-dom";
import {
  type CSSProperties,
  type FocusEvent,
  type ReactElement,
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

function chainFocusEvent<E extends { stopPropagation?(): void }>(
  a: ((e: E) => void) | undefined,
  b: (e: E) => void,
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
  /**
   * `top` (default): pill above the trigger.
   * `bottom`: pill below the trigger.
   * `auto`: `bottom` when the label is long, otherwise `top`.
   */
  side?: "top" | "bottom" | "auto";
}

const LONG_LABEL_CHARS = 28;

type AnchorRect = Pick<DOMRect, "left" | "top" | "right" | "bottom" | "width" | "height">;

function computeLayerStyle(
  rect: AnchorRect,
  opts: {
    text: string;
    side: "top" | "bottom" | "auto";
    tipWidth: number | null;
  },
): CSSProperties {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const pad = 12;
  const gap = 6;
  const maxW = Math.min(18 * 16, Math.max(120, vw - pad * 2));

  const isLong = opts.text.trim().length > LONG_LABEL_CHARS;
  const resolvedSide = opts.side === "auto" ? (isLong ? "bottom" : "top") : opts.side;

  const centerX = rect.left + rect.width / 2;

  const top =
    resolvedSide === "bottom" ? rect.bottom + gap : rect.top - gap;

  const maxH =
    resolvedSide === "bottom"
      ? Math.max(80, vh - top - pad)
      : Math.max(80, rect.top - gap - pad);

  const w = opts.tipWidth;
  const useMeasured = w != null && w > 0 && Number.isFinite(w);

  let left: number;
  let transform: string | undefined;

  if (useMeasured) {
    left = Math.max(pad, Math.min(centerX - w / 2, vw - pad - w));
    transform = resolvedSide === "top" ? "translateY(-100%)" : undefined;
  } else {
    left = centerX;
    transform =
      resolvedSide === "top" ? "translate(-50%, -100%)" : "translateX(-50%)";
  }

  return {
    position: "fixed",
    left,
    top,
    maxWidth: maxW,
    maxHeight: maxH,
    overflowY: "auto",
    zIndex: 10050,
    boxSizing: "border-box",
    pointerEvents: "none",
    transform,
    width: "max-content",
  };
}

/**
 * Hover/focus hint: dark pill near the trigger. Renders in a portal with `position: fixed`
 * so labels are not clipped by scrollable parents (`overflow: auto` / `hidden`).
 */
export function BlackTooltip({
  text,
  className = "",
  children,
  side = "top",
}: BlackTooltipProps) {
  if (!isValidElement(children)) {
    throw new Error("BlackTooltip expects a single React element child");
  }

  const [open, setOpen] = useState(false);
  const tooltipId = useId();
  const anchorRef = useRef<HTMLSpanElement>(null);
  const tooltipRef = useRef<HTMLSpanElement>(null);
  const [layerStyle, setLayerStyle] = useState<CSSProperties | null>(null);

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

  const syncPosition = useCallback(() => {
    if (!open) return;
    const anchor = anchorRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const tip = tooltipRef.current;
    const rawW = tip?.offsetWidth;
    const tipWidth =
      rawW != null && rawW > 0 && Number.isFinite(rawW) ? rawW : null;
    setLayerStyle(computeLayerStyle(rect, { text, side, tipWidth }));
  }, [open, text, side]);

  useLayoutEffect(() => {
    if (!open) {
      setLayerStyle(null);
      return;
    }

    syncPosition();

    const raf = requestAnimationFrame(() => {
      syncPosition();
    });

    window.addEventListener("scroll", syncPosition, true);
    window.addEventListener("resize", syncPosition);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", syncPosition, true);
      window.removeEventListener("resize", syncPosition);
    };
  }, [open, syncPosition]);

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

  const tooltipNode =
    open &&
    layerStyle &&
    typeof document !== "undefined" &&
    createPortal(
      <span
        ref={tooltipRef}
        id={tooltipId}
        role="tooltip"
        aria-hidden={!open}
        style={layerStyle}
        className={
          "rounded-md bg-neutral-900 px-2 py-1 text-center text-xs font-medium text-white shadow-sm " +
          "whitespace-normal break-words [overflow-wrap:anywhere] transition-opacity " +
          (open ? "opacity-100" : "opacity-0")
        }
      >
        {text}
      </span>,
      document.body,
    );

  return (
    <>
      <span
        ref={anchorRef}
        className={`relative inline-flex ${className}`.trim()}
        onPointerEnter={(e) => {
          if (e.pointerType !== "touch") setOpen(true);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== "touch") setOpen(false);
        }}
      >
        {child}
      </span>
      {tooltipNode}
    </>
  );
}
