import {
  type CSSProperties,
  useCallback,
  useLayoutEffect,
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
  flipHeightPx: number,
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
  /** Prefer below unless the preset list cannot fit; do not require full custom-panel height. */
  const fitsPreferredBelow = spaceBelow >= flipHeightPx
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
  /**
   * Height used only for above/below flip (defaults to min(maxHeight, preset list height)).
   * Keeps tall custom panels from forcing the menu above the trigger prematurely.
   */
  flipHeight?: number
  /** Re-measure when content changes (e.g. custom range panel opens). */
  layoutDeps?: readonly unknown[]
  /** Re-sync when the rendered menu panel resizes. */
  menuRef?: RefObject<HTMLElement | null>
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
  const maxHeightPx = options?.maxHeight ?? FILTER_DROPDOWN_MAX_HEIGHT
  const flipHeightPx =
    options?.flipHeight ??
    Math.min(maxHeightPx, FILTER_DROPDOWN_MAX_HEIGHT)
  const layoutDeps = options?.layoutDeps
  const menuRef = options?.menuRef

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
        flipHeightPx,
      ),
    )
  }, [open, anchorRef, minMenuWidthPx, maxHeightPx, flipHeightPx])

  useLayoutEffect(() => {
    if (!open) {
      setStyle(undefined)
      return
    }

    let cancelled = false
    const apply = () => {
      if (cancelled) return
      sync()
    }

    apply()
    const raf1 = requestAnimationFrame(() => {
      apply()
      requestAnimationFrame(apply)
    })

    window.addEventListener('resize', sync)
    window.addEventListener('scroll', sync, true)
    return () => {
      cancelled = true
      cancelAnimationFrame(raf1)
      window.removeEventListener('resize', sync)
      window.removeEventListener('scroll', sync, true)
    }
  }, [open, sync, ...(layoutDeps ?? [])])

  useLayoutEffect(() => {
    if (!open || !menuRef?.current) return
    const node = menuRef.current
    const ro = new ResizeObserver(() => sync())
    ro.observe(node)
    applySyncAfterMount(sync)
    return () => ro.disconnect()
  }, [open, sync, menuRef, style, ...(layoutDeps ?? [])])

  return open ? style : undefined
}

function applySyncAfterMount(sync: () => void): void {
  requestAnimationFrame(() => {
    sync()
    requestAnimationFrame(sync)
  })
}
