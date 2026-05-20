import {
  type CSSProperties,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react'

const VIEWPORT_MARGIN = 8
const BELOW_GAP = 4
export const FILTER_DROPDOWN_MAX_HEIGHT = 240
/** Above stacked headers / modals that use high z-index */
export const FILTER_DROPDOWN_Z_INDEX = 10_000

function computeFixedStyle(
  trigger: DOMRect,
  rtl: boolean,
  minMenuWidthPx: number,
  maxHeightPx: number,
): CSSProperties {
  const vw = window.innerWidth
  const vh = window.innerHeight
  const rawW = Math.max(trigger.width, minMenuWidthPx)
  const menuW = Math.min(rawW, vw - VIEWPORT_MARGIN * 2)
  let left = rtl ? trigger.right - menuW : trigger.left
  left = Math.max(
    VIEWPORT_MARGIN,
    Math.min(left, vw - menuW - VIEWPORT_MARGIN),
  )

  const spaceBelow = vh - VIEWPORT_MARGIN - trigger.bottom - BELOW_GAP
  const spaceAbove = trigger.top - VIEWPORT_MARGIN - BELOW_GAP
  const fitsPreferredBelow = spaceBelow >= maxHeightPx
  const openAbove =
    !fitsPreferredBelow && spaceAbove > spaceBelow && spaceAbove > 0

  const maxH = openAbove
    ? Math.min(maxHeightPx, Math.max(0, spaceAbove))
    : Math.min(maxHeightPx, Math.max(0, spaceBelow))

  const base: CSSProperties = {
    position: 'fixed',
    left: Math.round(left),
    width: Math.round(menuW),
    maxHeight: Math.round(maxH),
    zIndex: FILTER_DROPDOWN_Z_INDEX,
  }

  if (openAbove) {
    return {
      ...base,
      bottom: Math.round(vh - trigger.top + BELOW_GAP),
      top: 'auto',
    }
  }

  return {
    ...base,
    top: Math.round(trigger.bottom + BELOW_GAP),
    bottom: 'auto',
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

export interface FilterDropdownPositionOptions {
  /** Cap menu height (default {@link FILTER_DROPDOWN_MAX_HEIGHT}). */
  maxHeight?: number
  /** Re-measure when content changes (e.g. custom range panel opens). */
  layoutDeps?: readonly unknown[]
}

/**
 * Positions a filter dropdown with `position: fixed` so it stays aligned to the
 * trigger in both LTR and RTL and does not overflow narrow viewports.
 */
export function useFilterDropdownFixedStyle(
  open: boolean,
  anchorRef: RefObject<HTMLElement | null>,
  minMenuWidthPx: number,
  options?: FilterDropdownPositionOptions,
): CSSProperties | undefined {
  const [style, setStyle] = useState<CSSProperties | undefined>(undefined)
  const [positionReady, setPositionReady] = useState(false)
  const wasOpenRef = useRef(false)
  const maxHeightPx = options?.maxHeight ?? FILTER_DROPDOWN_MAX_HEIGHT
  const layoutDeps = options?.layoutDeps

  const sync = useCallback(() => {
    if (!open || !anchorRef.current || typeof window === 'undefined') return
    const el = anchorRef.current
    const rtl = getComputedStyle(el).direction === 'rtl'
    setStyle(
      computeFixedStyle(
        el.getBoundingClientRect(),
        rtl,
        minMenuWidthPx,
        maxHeightPx,
      ),
    )
  }, [open, anchorRef, minMenuWidthPx, maxHeightPx])

  useLayoutEffect(() => {
    if (!open) {
      setStyle(undefined)
      setPositionReady(false)
      wasOpenRef.current = false
      return
    }

    const isInitialOpen = !wasOpenRef.current
    wasOpenRef.current = true

    let cancelled = false
    const apply = () => {
      if (cancelled) return
      sync()
      setPositionReady(true)
    }

    if (isInitialOpen) {
      requestAnimationFrame(() => {
        requestAnimationFrame(apply)
      })
    } else {
      apply()
    }

    window.addEventListener('resize', sync)
    window.addEventListener('scroll', sync, true)
    return () => {
      cancelled = true
      window.removeEventListener('resize', sync)
      window.removeEventListener('scroll', sync, true)
    }
  }, [open, sync, ...(layoutDeps ?? [])])

  return open && positionReady ? style : undefined
}
