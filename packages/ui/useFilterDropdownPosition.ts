import {
  type CSSProperties,
  useCallback,
  useLayoutEffect,
  useState,
  type RefObject,
} from 'react'

const VIEWPORT_MARGIN = 8
const BELOW_GAP = 4
const MAX_HEIGHT = 240
/** Above stacked headers / modals that use high z-index */
export const FILTER_DROPDOWN_Z_INDEX = 10_000

function computeFixedStyle(
  trigger: DOMRect,
  rtl: boolean,
  minMenuWidthPx: number,
): CSSProperties {
  const vw = window.innerWidth
  const rawW = Math.max(trigger.width, minMenuWidthPx)
  const menuW = Math.min(rawW, vw - VIEWPORT_MARGIN * 2)
  let left = rtl ? trigger.right - menuW : trigger.left
  left = Math.max(
    VIEWPORT_MARGIN,
    Math.min(left, vw - menuW - VIEWPORT_MARGIN),
  )
  return {
    position: 'fixed',
    left,
    top: trigger.bottom + BELOW_GAP,
    width: menuW,
    maxHeight: MAX_HEIGHT,
    zIndex: FILTER_DROPDOWN_Z_INDEX,
  }
}

/** Parses "200px" or "200" from toolbar props */
export function parseMinWidthPx(value: string | undefined): number {
  if (value == null || value === '') return 0
  const s = value.trim()
  const px = /^(\d+(?:\.\d+)?)px$/i.exec(s)
  if (px) return Number(px[1])
  const n = parseFloat(s)
  return Number.isFinite(n) ? n : 0
}

/**
 * Positions a filter dropdown with `position: fixed` so it stays aligned to the
 * trigger in both LTR and RTL and does not overflow narrow viewports.
 */
export function useFilterDropdownFixedStyle(
  open: boolean,
  anchorRef: RefObject<HTMLElement | null>,
  minMenuWidthPx: number,
): CSSProperties | undefined {
  const [style, setStyle] = useState<CSSProperties | undefined>(undefined)

  const sync = useCallback(() => {
    if (!open || !anchorRef.current || typeof window === 'undefined') return
    const el = anchorRef.current
    const rtl = getComputedStyle(el).direction === 'rtl'
    setStyle(computeFixedStyle(el.getBoundingClientRect(), rtl, minMenuWidthPx))
  }, [open, anchorRef, minMenuWidthPx])

  useLayoutEffect(() => {
    if (!open) {
      setStyle(undefined)
      return
    }
    sync()
    window.addEventListener('resize', sync)
    window.addEventListener('scroll', sync, true)
    return () => {
      window.removeEventListener('resize', sync)
      window.removeEventListener('scroll', sync, true)
    }
  }, [open, sync])

  return open ? style : undefined
}
