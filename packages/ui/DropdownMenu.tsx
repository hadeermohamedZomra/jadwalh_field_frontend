import { useState, useRef, useEffect, useCallback, type ReactNode } from "react"
import { createPortal } from "react-dom"

type Align = "left" | "right"

export interface DropdownMenuProps {
    trigger: ReactNode
    children: (close: () => void) => ReactNode
    align?: Align
    isRTL?: boolean
    width?: number
    className?: string
}

export function DropdownMenu({
    trigger,
    children,
    align,
    isRTL = false,
    width = 200,
    className = "",
}: DropdownMenuProps) {
    const resolvedAlign = align ?? (isRTL ? "left" : "right")

    const [isOpen, setIsOpen] = useState(false)
    const [menuPos, setMenuPos] = useState({ top: 0, left: 0 })
    const triggerRef = useRef<HTMLDivElement>(null)
    const menuRef = useRef<HTMLDivElement>(null)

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

        document.addEventListener("mousedown", handleClickOutside)
        return () =>
            document.removeEventListener("mousedown", handleClickOutside)
    }, [isOpen])

    const toggle = useCallback(() => {
        if (isOpen) {
            setIsOpen(false)
            return
        }
        const rect = triggerRef.current?.getBoundingClientRect()
        if (!rect) return

        setMenuPos({
            top: rect.bottom + 4,
            left:
                resolvedAlign === "left"
                    ? rect.left
                    : rect.right - width,
        })
        setIsOpen(true)
    }, [isOpen, resolvedAlign, width])

    const close = useCallback(() => setIsOpen(false), [])

    return (
        <>
            <div
                ref={triggerRef}
                onClick={toggle}
                className="inline-flex cursor-pointer"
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
                            width,
                        }}
                    >
                        {children(close)}
                    </div>,
                    document.body,
                )}
        </>
    )
}
