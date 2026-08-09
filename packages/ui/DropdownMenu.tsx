import { useState, useRef, useEffect, useLayoutEffect, useCallback, type ReactNode } from "react"
import { createPortal } from "react-dom"
import {
    getAnchoredDropdownStyle,
    getScrollableAncestors,
    computeAnchoredDropdownRect,
    type AnchoredDropdownRect,
} from "./useAnchoredDropdownPosition"

type Align = "left" | "right"

const DEFAULT_MENU_MAX_HEIGHT = 320
const FLIP_MIN_SPACE = 96
const MENU_GAP = 4
const VIEWPORT_MARGIN = 8

export interface DropdownMenuProps {
    trigger: ReactNode
    children: (close: () => void) => ReactNode
    align?: Align
    isRTL?: boolean
    width?: number
    matchTriggerWidth?: boolean
    /** Max menu height before scrolling; also used for flip calculations. */
    maxHeight?: number
    /** Open above the trigger when possible (useful near the bottom of modals). */
    preferOpenAbove?: boolean
    /** Classes on the floating menu panel (portaled to `document.body`). */
    className?: string
    /** Classes on the trigger wrapper (e.g. `hidden` to hide the whole control). */
    wrapperClassName?: string
}

function collectScrollTargets(anchor: HTMLElement): HTMLElement[] {
    const seen = new Set<HTMLElement>()
    const add = (el: HTMLElement | null | undefined) => {
        if (el && !seen.has(el)) seen.add(el)
    }

    getScrollableAncestors(anchor).forEach(add)
    add(document.querySelector<HTMLElement>("[data-route-scroll-container]"))

    return [...seen]
}

function alignLeft(
    trigger: DOMRect,
    menuWidth: number,
    align: Align,
): number {
    const rawLeft = align === "left" ? trigger.left : trigger.right - menuWidth
    return Math.max(
        VIEWPORT_MARGIN,
        Math.min(rawLeft, window.innerWidth - menuWidth - VIEWPORT_MARGIN),
    )
}

export function DropdownMenu({
    trigger,
    children,
    align,
    isRTL = false,
    width,
    matchTriggerWidth = false,
    maxHeight: maxHeightProp = DEFAULT_MENU_MAX_HEIGHT,
    preferOpenAbove = false,
    className = "",
    wrapperClassName = "",
}: DropdownMenuProps) {
    const resolvedAlign = align ?? (isRTL ? "left" : "right")

    const [isOpen, setIsOpen] = useState(false)
    const [menuPos, setMenuPos] = useState<AnchoredDropdownRect | null>(null)
    const triggerRef = useRef<HTMLDivElement>(null)
    const menuRef = useRef<HTMLDivElement>(null)

    const updateMenuPosition = useCallback(() => {
        const rect = triggerRef.current?.getBoundingClientRect()
        if (!rect) return

        const measuredWidth = matchTriggerWidth
            ? rect.width
            : (width ?? menuRef.current?.offsetWidth ?? width ?? 0)

        const spaceAbove = rect.top - MENU_GAP - VIEWPORT_MARGIN
        const forceAbove =
            preferOpenAbove && spaceAbove >= FLIP_MIN_SPACE

        const computed = forceAbove
            ? ({
                  left: 0,
                  top: 0,
                  bottom: window.innerHeight - rect.top + MENU_GAP,
                  width: measuredWidth || rect.width,
                  maxHeight: Math.min(maxHeightProp, Math.max(0, spaceAbove)),
                  placement: "above" as const,
              })
            : computeAnchoredDropdownRect(rect, {
                  gap: MENU_GAP,
                  viewportMargin: VIEWPORT_MARGIN,
                  preferredMaxHeight: maxHeightProp,
                  minHeight: FLIP_MIN_SPACE,
                  width: measuredWidth || undefined,
              })

        const menuWidth = measuredWidth || computed.width
        setMenuPos({
            ...computed,
            left: alignLeft(rect, menuWidth, resolvedAlign),
            width: menuWidth,
        })
    }, [resolvedAlign, width, matchTriggerWidth, maxHeightProp, preferOpenAbove])

    const scheduleMenuPositionUpdate = useCallback(() => {
        updateMenuPosition()
        let raf2 = 0
        const raf1 = requestAnimationFrame(() => {
            updateMenuPosition()
            raf2 = requestAnimationFrame(updateMenuPosition)
        })
        const t0 = window.setTimeout(updateMenuPosition, 0)
        return () => {
            cancelAnimationFrame(raf1)
            cancelAnimationFrame(raf2)
            window.clearTimeout(t0)
        }
    }, [updateMenuPosition])

    useEffect(() => {
        if (!isOpen) return

        const handleClickOutside = (e: MouseEvent) => {
            const target = e.target as Node
            if (
                !menuRef.current?.contains(target) &&
                !triggerRef.current?.contains(target)
            ) {
                setIsOpen(false)
            }
        }

        document.addEventListener("mousedown", handleClickOutside, true)
        return () =>
            document.removeEventListener("mousedown", handleClickOutside, true)
    }, [isOpen])

    useLayoutEffect(() => {
        if (!isOpen) return
        return scheduleMenuPositionUpdate()
    }, [isOpen, scheduleMenuPositionUpdate])

    useEffect(() => {
        if (!isOpen) return
        const anchor = triggerRef.current
        if (!anchor) return

        const onReposition = () => updateMenuPosition()
        const scrollTargets = collectScrollTargets(anchor)

        window.addEventListener("scroll", onReposition, true)
        window.addEventListener("resize", onReposition)
        window.visualViewport?.addEventListener("resize", onReposition)
        window.visualViewport?.addEventListener("scroll", onReposition)
        scrollTargets.forEach((el) => {
            el.addEventListener("scroll", onReposition, { passive: true })
        })

        let ro: ResizeObserver | null = null
        if (typeof ResizeObserver !== "undefined") {
            ro = new ResizeObserver(onReposition)
            ro.observe(anchor)
            if (menuRef.current) ro.observe(menuRef.current)
        }

        let rafId = 0
        let lastRect = anchor.getBoundingClientRect()
        const trackAnchorMovement = () => {
            const nextRect = anchor.getBoundingClientRect()
            const moved =
                Math.abs(nextRect.left - lastRect.left) > 0.5 ||
                Math.abs(nextRect.top - lastRect.top) > 0.5
            if (moved) {
                lastRect = nextRect
                updateMenuPosition()
            }
            rafId = requestAnimationFrame(trackAnchorMovement)
        }
        rafId = requestAnimationFrame(trackAnchorMovement)

        return () => {
            window.removeEventListener("scroll", onReposition, true)
            window.removeEventListener("resize", onReposition)
            window.visualViewport?.removeEventListener("resize", onReposition)
            window.visualViewport?.removeEventListener("scroll", onReposition)
            scrollTargets.forEach((el) => {
                el.removeEventListener("scroll", onReposition)
            })
            ro?.disconnect()
            cancelAnimationFrame(rafId)
        }
    }, [isOpen, updateMenuPosition])

    const toggle = useCallback(() => {
        if (isOpen) {
            setIsOpen(false)
            return
        }
        const rect = triggerRef.current?.getBoundingClientRect()
        if (!rect) return
        const seed = computeAnchoredDropdownRect(rect, {
            preferredMaxHeight: maxHeightProp,
            minHeight: FLIP_MIN_SPACE,
            width: width ?? undefined,
        })
        setMenuPos({
            ...seed,
            left: alignLeft(rect, width ?? seed.width, resolvedAlign),
            width: width ?? seed.width,
        })
        setIsOpen(true)
    }, [isOpen, maxHeightProp, width, resolvedAlign])

    const close = useCallback(() => setIsOpen(false), [])

    return (
        <>
            <div
                ref={triggerRef}
                onClick={toggle}
                className={`inline-flex cursor-pointer ${wrapperClassName}`.trim()}
            >
                {trigger}
            </div>

            {isOpen &&
                menuPos &&
                createPortal(
                    <div
                        ref={menuRef}
                        className={`fixed overflow-y-auto rounded-lg bg-white shadow-lg ${className}`}
                        style={{
                            ...getAnchoredDropdownStyle(menuPos),
                            width: menuPos.width || (width ?? "max-content"),
                            zIndex: 2147483001,
                        }}
                    >
                        {children(close)}
                    </div>,
                    document.body,
                )}
        </>
    )
}
