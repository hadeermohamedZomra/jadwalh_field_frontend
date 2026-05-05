import { useState, useRef, useEffect, useLayoutEffect, useCallback, type ReactNode } from "react"
import { createPortal } from "react-dom"

type Align = "left" | "right"

export interface DropdownMenuProps {
    trigger: ReactNode
    children: (close: () => void) => ReactNode
    align?: Align
    isRTL?: boolean
    width?: number
    matchTriggerWidth?: boolean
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
    className = "",
    wrapperClassName = "",
}: DropdownMenuProps) {
    const resolvedAlign = align ?? (isRTL ? "left" : "right")

    const [isOpen, setIsOpen] = useState(false)
    const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 0 })
    const triggerRectRef = useRef<DOMRect | null>(null)
    const triggerRef = useRef<HTMLDivElement>(null)
    const menuRef = useRef<HTMLDivElement>(null)

    const updateMenuPosition = useCallback(() => {
        const rect = triggerRef.current?.getBoundingClientRect()
        if (!rect || !menuRef.current) return
        const actualWidth = matchTriggerWidth
            ? rect.width
            : (width ?? menuRef.current.offsetWidth)
        const rawLeft =
            resolvedAlign === "left"
                ? rect.left
                : rect.right - actualWidth
        const clampedLeft = Math.max(8, Math.min(rawLeft, window.innerWidth - actualWidth - 8))
        setMenuPos({ top: rect.bottom + 4, left: clampedLeft, width: actualWidth })
    }, [resolvedAlign, width, matchTriggerWidth])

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

        return () => {
            scrollParents.forEach((target) => {
                target.removeEventListener("scroll", updateMenuPosition)
            })
            window.removeEventListener("resize", updateMenuPosition)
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
        setMenuPos({ top: rect.bottom + 4, left: rect.left, width: 0 })
        setIsOpen(true)
    }, [isOpen])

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
                        className={`fixed bg-white rounded-lg shadow-lg z-[2000] overflow-hidden ${className}`}
                        style={{
                            top: menuPos.top,
                            left: menuPos.left,
                            width: menuPos.width || (width ?? "max-content"),
                        }}
                    >
                        {children(close)}
                    </div>,
                    document.body,
                )}
        </>
    )
}
