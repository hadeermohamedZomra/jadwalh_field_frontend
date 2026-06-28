import { useState, useRef, useEffect, useLayoutEffect, useCallback, type ReactNode } from "react"
import { createPortal } from "react-dom"

type Align = "left" | "right"

const VIEWPORT_MARGIN = 8
const MENU_GAP = 4
const DEFAULT_MENU_MAX_HEIGHT = 320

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
    const triggerRectRef = useRef<DOMRect | null>(null)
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
            ? spaceAbove >= 120
            : spaceBelow < 160 && spaceAbove > spaceBelow
        const availableSpace = Math.max(
            120,
            Math.min(maxHeightProp, openAbove ? spaceAbove : spaceBelow),
        )

        const top = openAbove
            ? Math.max(
                  viewportTop + VIEWPORT_MARGIN,
                  rect.top - MENU_GAP - availableSpace,
              )
            : Math.min(
                  rect.bottom + MENU_GAP,
                  viewportTop + viewportHeight - VIEWPORT_MARGIN - availableSpace,
              )

        setMenuPos({
            top,
            left: clampedLeft,
            width: actualWidth,
            maxHeight: availableSpace,
        })
    }, [resolvedAlign, width, matchTriggerWidth, maxHeightProp, preferOpenAbove])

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

    // Runs after the menu renders but before browser paint — no visible flash.
    useLayoutEffect(() => {
        if (!isOpen || !menuRef.current || !triggerRectRef.current) return
        updateMenuPosition()
        requestAnimationFrame(updateMenuPosition)
    }, [isOpen, updateMenuPosition])

    // Reposition menu when page or scroll containers scroll (fixed menu stays aligned with trigger).
    useEffect(() => {
        if (!isOpen || !triggerRef.current) return

        const scrollParents: (Window | Element)[] = [window]
        let el: HTMLElement | null = triggerRef.current
        while ((el = el.parentElement)) {
            const style = getComputedStyle(el)
            const overflow = style.overflow + style.overflowY + style.overflowX
            if (/(auto|scroll|overlay)/.test(overflow)) {
                scrollParents.push(el)
            }
        }

        scrollParents.forEach((target) => {
            target.addEventListener("scroll", updateMenuPosition, { passive: true })
        })
        window.addEventListener("resize", updateMenuPosition)
        window.visualViewport?.addEventListener("resize", updateMenuPosition)
        window.visualViewport?.addEventListener("scroll", updateMenuPosition)

        return () => {
            scrollParents.forEach((target) => {
                target.removeEventListener("scroll", updateMenuPosition)
            })
            window.removeEventListener("resize", updateMenuPosition)
            window.visualViewport?.removeEventListener("resize", updateMenuPosition)
            window.visualViewport?.removeEventListener("scroll", updateMenuPosition)
        }
    }, [isOpen, updateMenuPosition])

    const toggle = useCallback(() => {
        if (isOpen) {
            setIsOpen(false)
            return
        }
        const rect = triggerRef.current?.getBoundingClientRect()
        if (!rect) return
        triggerRectRef.current = rect
        setMenuPos({
            top: rect.bottom + MENU_GAP,
            left: rect.left,
            width: width ?? 0,
            maxHeight: maxHeightProp,
        })
        setIsOpen(true)
    }, [isOpen, maxHeightProp, width])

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
