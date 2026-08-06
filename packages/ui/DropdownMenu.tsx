import { useState, useRef, useEffect, useLayoutEffect, useCallback, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { getScrollableAncestors } from "./useAnchoredDropdownPosition"

type Align = "left" | "right"

const VIEWPORT_MARGIN = 8
const MENU_GAP = 4
const DEFAULT_MENU_MAX_HEIGHT = 320
const FLIP_MIN_SPACE = 140

interface MenuPosition {
    top: number
    left: number
    width: number
    maxHeight: number
}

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
    const [menuPos, setMenuPos] = useState<MenuPosition>({
        top: 0,
        left: 0,
        width: 0,
        maxHeight: maxHeightProp,
    })
    const triggerRef = useRef<HTMLDivElement>(null)
    const menuRef = useRef<HTMLDivElement>(null)

    const updateMenuPosition = useCallback(() => {
        const rect = triggerRef.current?.getBoundingClientRect()
        if (!rect || !menuRef.current) return

        const vv = window.visualViewport
        const viewportTop = vv?.offsetTop ?? 0
        const viewportLeft = vv?.offsetLeft ?? 0
        const viewportHeight = vv?.height ?? window.innerHeight
        const viewportWidth = vv?.width ?? window.innerWidth

        const actualWidth = matchTriggerWidth
            ? rect.width
            : (width ?? menuRef.current.offsetWidth)
        const rawLeft =
            resolvedAlign === "left"
                ? rect.left
                : rect.right - actualWidth
        const clampedLeft = Math.max(
            viewportLeft + VIEWPORT_MARGIN,
            Math.min(
                rawLeft,
                viewportLeft + viewportWidth - actualWidth - VIEWPORT_MARGIN,
            ),
        )

        const spaceBelow =
            viewportTop + viewportHeight - rect.bottom - MENU_GAP - VIEWPORT_MARGIN
        const spaceAbove = rect.top - viewportTop - MENU_GAP - VIEWPORT_MARGIN
        const openAbove = preferOpenAbove
            ? spaceAbove >= FLIP_MIN_SPACE
            : spaceBelow < FLIP_MIN_SPACE && spaceAbove > spaceBelow
        const availableSpace = Math.max(
            120,
            Math.min(maxHeightProp, openAbove ? spaceAbove : spaceBelow),
        )

        const top = openAbove
            ? Math.max(
                  viewportTop + VIEWPORT_MARGIN,
                  rect.top - MENU_GAP - availableSpace,
              )
            : rect.bottom + MENU_GAP

        setMenuPos({
            top,
            left: clampedLeft,
            width: actualWidth,
            maxHeight: availableSpace,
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

        // Capture phase so nested triggers that call `stopPropagation()` on
        // mousedown (e.g. DnD row handles) still close other open menus.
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
        setMenuPos({
            top: rect.bottom + MENU_GAP,
            left: resolvedAlign === "left" ? rect.left : rect.right - (width ?? 0),
            width: width ?? 0,
            maxHeight: maxHeightProp,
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
                createPortal(
                    <div
                        ref={menuRef}
                        className={`fixed overflow-y-auto rounded-lg bg-white shadow-lg ${className}`}
                        style={{
                            top: menuPos.top,
                            left: menuPos.left,
                            width: menuPos.width || (width ?? "max-content"),
                            maxHeight: menuPos.maxHeight,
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
