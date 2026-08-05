import { DropDownListComponent } from '@syncfusion/ej2-react-dropdowns'
import type { DropDownListModel } from '@syncfusion/ej2-dropdowns'
import { FormLabel } from './FormLabel'
import { useSelectNoRecordsMessage, useSelectPlaceholder } from './SelectNoRecordsContext'
import { useCallback, useRef, type CSSProperties, type ReactNode } from 'react'

const VIEWPORT_MARGIN = 8
const POPUP_GAP = 0
const DEFAULT_MAX_POPUP_HEIGHT = 240
const MODAL_POPUP_Z_INDEX = 2147483001

function isScrollableElement(element: HTMLElement) {
  const style = getComputedStyle(element)
  return /(auto|scroll|overlay)/.test(
    `${style.overflow}${style.overflowY}${style.overflowX}`,
  )
}

function getScrollableAncestors(element: HTMLElement) {
  const ancestors: HTMLElement[] = []
  let current = element.parentElement

  while (current) {
    if (isScrollableElement(current)) {
      ancestors.push(current)
    }
    current = current.parentElement
  }

  return ancestors
}

type SelectPopupInstance = {
  hidePopup?: () => void
  refreshPopup?: () => void
  popupObj?: {
    element: HTMLElement
    refreshPosition?: (target: HTMLElement) => void
    resolveCollision?: () => void
  }
  inputWrapper?: { container: HTMLElement }
}

export interface SelectOption {
  value: string | number
  text: string
  disabled?: boolean
}

interface SyncfusionSelectProps extends Omit<DropDownListModel, 'value' | 'placeholder' | 'floatLabelType' | 'change' | 'dataSource' | 'fields'> {
  className?: string
  fullWidth?: boolean
  placeholder?: string
  value?: string | number
  floatLabelType?: 'Auto' | 'Always' | 'Never'
  dataSource?: SelectOption[] | string[] | number[]
  change?: (args: any) => void
  fields?: { value?: string; text?: string; disabled?: string }
  /** Input id for accessibility. When label is set, used for FormLabel htmlFor; auto-generated if not provided. */
  id?: string
  /** Optional label rendered above the input (uses FormLabel). When set, id is used for label association. */
  label?: ReactNode
  /** When true, shows error border (red). Use with form validation. */
  error?: boolean
  /** When true, opens popup in full screen on touch devices (recommended for mobile). */
  fullScreenMode?: boolean
  /**
   * Repositions the popup against the viewport after open.
   * Use inside fixed / transformed containers (e.g. Syncfusion `Modal` / `Dialog`) where
   * Syncfusion's default body-portal positioning can drift on narrow viewports.
   */
  repositionPopupOnOpen?: boolean
  /** When true, closes the popup if an ancestor/page scroll occurs while it is open. */
  closePopupOnParentScroll?: boolean
  /** When true, the popup can grow wider than the field to fit long option text. */
  expandPopupToContentWidth?: boolean
  /** Maximum popup height used by the viewport-aware positioning helper. */
  maxPopupHeight?: number
}

const noRecordsCenteredStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  padding: '8px 12px',
  minHeight: 40,
  width: '100%',
  boxSizing: 'border-box',
}

function getPopupContentWidth(popupEl: HTMLElement) {
  const widthCandidates = [
    popupEl.scrollWidth,
    popupEl.offsetWidth,
    ...Array.from(
      popupEl.querySelectorAll<HTMLElement>(
        '.e-content, .e-list-parent, .e-dropdownbase, .e-list-item',
      ),
    ).flatMap((element) => [element.scrollWidth, element.offsetWidth]),
  ].filter((width) => Number.isFinite(width) && width > 0)

  return widthCandidates.length > 0 ? Math.max(...widthCandidates) : 0
}

function getPopupContentHeight(popupEl: HTMLElement) {
  const heightCandidates = [
    popupEl.scrollHeight,
    popupEl.offsetHeight,
    ...Array.from(
      popupEl.querySelectorAll<HTMLElement>(
        '.e-content, .e-list-parent, .e-dropdownbase, .e-list-item',
      ),
    ).flatMap((element) => [element.scrollHeight, element.offsetHeight]),
  ].filter((height) => Number.isFinite(height) && height > 0)

  return heightCandidates.length > 0 ? Math.max(...heightCandidates) : 0
}

function getPopupScrollContainer(popupEl: HTMLElement) {
  return (
    popupEl.querySelector<HTMLElement>('.e-content') ??
    popupEl.querySelector<HTMLElement>('.e-list-parent') ??
    popupEl.querySelector<HTMLElement>('.e-dropdownbase')
  )
}

function positionPopupFixed(
  anchor: HTMLElement,
  popupEl: HTMLElement,
  zIndex: number,
  expandPopupToContentWidth: boolean,
  maxPopupHeight: number,
) {
  const rect = anchor.getBoundingClientRect()
  const rtl = getComputedStyle(anchor).direction === 'rtl'
  const vv = window.visualViewport
  const viewportOffsetLeft = Math.round(vv?.offsetLeft ?? 0)
  const viewportOffsetTop = Math.round(vv?.offsetTop ?? 0)
  const viewportWidth = Math.round(vv?.width ?? window.innerWidth)
  const viewportHeight = Math.round(vv?.height ?? window.innerHeight)
  const isPhoneCodePopup =
    popupEl.classList.contains('phone-code-select') ||
    popupEl.classList.contains('phone-code-dropdown-popup')
  const contentWidth = getPopupContentWidth(popupEl)
  const contentHeight = getPopupContentHeight(popupEl)
  const popupWidth = Math.min(
    isPhoneCodePopup
      ? rect.width
      : expandPopupToContentWidth
        ? Math.max(rect.width, contentWidth + 16, popupEl.offsetWidth || rect.width)
        : rect.width,
    Math.max(0, viewportWidth - VIEWPORT_MARGIN * 2),
  )
  let left = rtl
    ? viewportOffsetLeft + rect.right - popupWidth
    : viewportOffsetLeft + rect.left
  left = Math.max(
    viewportOffsetLeft + VIEWPORT_MARGIN,
    Math.min(
      left,
      viewportOffsetLeft + viewportWidth - popupWidth - VIEWPORT_MARGIN,
    ),
  )

  const desiredHeight = Math.min(
    maxPopupHeight,
    Math.max(contentHeight, popupEl.offsetHeight || 0, 120),
  )
  const spaceBelow =
    viewportHeight - rect.bottom - POPUP_GAP - VIEWPORT_MARGIN
  const spaceAbove = rect.top - POPUP_GAP - VIEWPORT_MARGIN
  const openAbove = spaceBelow < desiredHeight && spaceAbove > 0
  const maxHeight = Math.max(
    0,
    Math.min(maxPopupHeight, openAbove ? spaceAbove : spaceBelow),
  )
  const top = openAbove
    ? Math.max(
        viewportOffsetTop + VIEWPORT_MARGIN,
        viewportOffsetTop + rect.top - POPUP_GAP - maxHeight,
      )
    : Math.min(
        viewportOffsetTop + rect.bottom + POPUP_GAP,
        viewportOffsetTop + viewportHeight - VIEWPORT_MARGIN - maxHeight,
      )

  popupEl.style.setProperty('position', 'fixed', 'important')
  popupEl.style.setProperty('box-sizing', 'border-box', 'important')
  popupEl.style.setProperty('left', `${left}px`, 'important')
  popupEl.style.setProperty('top', `${top}px`, 'important')
  popupEl.style.setProperty('right', 'auto', 'important')
  popupEl.style.setProperty('bottom', 'auto', 'important')
  popupEl.style.setProperty('transform', 'none', 'important')
  popupEl.style.setProperty('overflow', 'hidden', 'important')
  popupEl.style.setProperty('width', `${popupWidth}px`, 'important')
  popupEl.style.setProperty('max-height', `${maxHeight}px`, 'important')
  popupEl.style.setProperty('z-index', String(zIndex), 'important')
  popupEl.style.setProperty('visibility', 'visible', 'important')

  const scrollContainer = getPopupScrollContainer(popupEl)
  popupEl
    .querySelectorAll<HTMLElement>('.e-content, .e-list-parent, .e-dropdownbase')
    .forEach((element) => {
      element.style.setProperty('box-sizing', 'border-box', 'important')
      if (element === scrollContainer) {
        element.style.setProperty('max-height', `${maxHeight}px`, 'important')
        element.style.setProperty('overflow-y', 'auto', 'important')
        element.style.setProperty('overflow-x', 'hidden', 'important')
        return
      }
      element.style.removeProperty('max-height')
      element.style.setProperty('overflow-y', 'visible', 'important')
      element.style.setProperty('overflow-x', 'visible', 'important')
    })

  if (isPhoneCodePopup) {
    popupEl.style.setProperty('direction', 'ltr', 'important')
    popupEl.querySelectorAll<HTMLElement>('.e-dropdownbase, .e-list-parent').forEach(
      (element) => {
        element.style.setProperty('direction', 'ltr', 'important')
        element.style.setProperty('box-sizing', 'border-box', 'important')
        element.style.setProperty('width', '100%', 'important')
        element.style.setProperty('max-width', '100%', 'important')
        element.style.setProperty('overflow', 'visible', 'important')
      },
    )
    popupEl.querySelectorAll<HTMLElement>('.e-content').forEach((element) => {
      element.style.setProperty('direction', 'ltr', 'important')
      element.style.setProperty('box-sizing', 'border-box', 'important')
      element.style.setProperty('width', '100%', 'important')
      element.style.setProperty('max-width', '100%', 'important')
      element.style.setProperty('height', '100%', 'important')
      element.style.setProperty('max-height', `${maxHeight}px`, 'important')
      element.style.setProperty('overflow-x', 'hidden', 'important')
      element.style.setProperty('overflow-y', 'auto', 'important')
      element.style.setProperty('-webkit-overflow-scrolling', 'touch', 'important')
    })
  }
}

function applyPopupScrollContainment(popupEl: HTMLElement) {
  popupEl.style.setProperty('overscroll-behavior', 'contain', 'important')
  popupEl.style.setProperty('touch-action', 'pan-y', 'important')

  const scrollContainer = getPopupScrollContainer(popupEl)
  if (!scrollContainer) return
  scrollContainer.style.setProperty('overscroll-behavior', 'contain', 'important')
  scrollContainer.style.setProperty('-webkit-overflow-scrolling', 'touch', 'important')
  scrollContainer.style.setProperty('touch-action', 'pan-y', 'important')
}

/**
 * Syncfusion Select styled with Tailwind: same as input, 38px height, 8px radius.
 * Uses Syncfusion's built-in dropdown arrow. Overrides in app CSS via .syncfusion-select-wrapper.
 * "No records" message comes from SelectNoRecordsContext (app provides localized string) and is centered in the dropdown.
 */
export function SyncfusionSelect({
  className = '',
  fullWidth = true,
  placeholder: placeholderProp,
  dataSource = [],
  fields = { value: 'value', text: 'text' },
  error = false,
  id,
  label,
  floatLabelType,
  width,
  filterType = 'Contains',
  cssClass: cssClassProp,
  repositionPopupOnOpen = false,
  closePopupOnParentScroll = false,
  expandPopupToContentWidth = true,
  maxPopupHeight = DEFAULT_MAX_POPUP_HEIGHT,
  zIndex = 100000,
  open: openProp,
  close: closeProp,
  destroyed: destroyedProp,
  change,
  ...props
}: SyncfusionSelectProps) {
  const resolvedFloatLabelType =
    label != null ? floatLabelType ?? 'Never' : floatLabelType ?? 'Never'
  const resolvedWidth = fullWidth ? width ?? '100%' : width

  const noRecordsMessage = useSelectNoRecordsMessage()
  const defaultPlaceholder = useSelectPlaceholder()
  const placeholder =
    placeholderProp ?? (label != null ? defaultPlaceholder : '')
  const ddlRef = useRef<DropDownListComponent>(null)
  const changeRef = useRef(change)
  changeRef.current = change
  const handleChange = useCallback((args: unknown) => {
    changeRef.current?.(args)
  }, [])
  const zIndexRef = useRef(zIndex)
  const cleanupPopupPositionRef = useRef<(() => void) | null>(null)
  zIndexRef.current = zIndex
  const cssClass = ['e-outline', cssClassProp].filter(Boolean).join(' ')
  const htmlAttrs: Record<string, string> = {
    ...(props.htmlAttributes as Record<string, string> | undefined),
    ...(id && { id }),
  }

  const cleanupPopupPositioning = useCallback(() => {
    cleanupPopupPositionRef.current?.()
    cleanupPopupPositionRef.current = null
  }, [])

  const schedulePopupLayerFix = useCallback(() => {
    cleanupPopupPositioning()

    const run = () => {
      const inst = ddlRef.current as unknown as SelectPopupInstance | null
      const anchor = inst?.inputWrapper?.container
      const popup = inst?.popupObj
      if (!anchor || !popup?.element) return false
      const popupZIndex = Math.max(zIndexRef.current, MODAL_POPUP_Z_INDEX)

      popup.element.style.setProperty('z-index', String(popupZIndex), 'important')
      if (!repositionPopupOnOpen) {
        popup.refreshPosition?.(anchor)
        popup.resolveCollision?.()
        return true
      }

      inst.refreshPopup?.()
      positionPopupFixed(
        anchor,
        popup.element,
        popupZIndex,
        expandPopupToContentWidth,
        maxPopupHeight,
      )
      applyPopupScrollContainment(popup.element)
      return true
    }

    const scheduleAttempt = () => {
      let tries = 0
      const tick = () => {
        if (run() || tries >= 6) return
        tries += 1
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    }

    const attachObservers = () => {
      const inst = ddlRef.current as unknown as SelectPopupInstance | null
      const anchor = inst?.inputWrapper?.container
      if (!anchor) return

      const onAnchorScroll = () => {
        if (closePopupOnParentScroll) {
          inst?.hidePopup?.()
          return
        }
        requestAnimationFrame(() => {
          run()
        })
      }
      const scrollParents = getScrollableAncestors(anchor)

      window.addEventListener('resize', onAnchorScroll)
      window.addEventListener('scroll', onAnchorScroll, { passive: true })
      scrollParents.forEach((parent) => {
        parent.addEventListener('scroll', onAnchorScroll, { passive: true })
      })

      const vv = window.visualViewport
      vv?.addEventListener('resize', onAnchorScroll, { passive: true })
      vv?.addEventListener('scroll', onAnchorScroll, { passive: true })

      let ro: ResizeObserver | null = null
      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(() => {
          requestAnimationFrame(() => {
            run()
          })
        })
        ro.observe(anchor)
      }

      let rafId = 0
      let stopTrackingTimer = 0
      let lastRect = anchor.getBoundingClientRect()
      const trackAnchorMovement = () => {
        const nextRect = anchor.getBoundingClientRect()
        const moved =
          Math.abs(nextRect.left - lastRect.left) > 1 ||
          Math.abs(nextRect.top - lastRect.top) > 1 ||
          Math.abs(nextRect.width - lastRect.width) > 1 ||
          Math.abs(nextRect.height - lastRect.height) > 1
        if (moved) {
          lastRect = nextRect
          run()
        }
        rafId = window.requestAnimationFrame(trackAnchorMovement)
      }
      rafId = window.requestAnimationFrame(trackAnchorMovement)
      stopTrackingTimer = window.setTimeout(() => {
        if (rafId) {
          window.cancelAnimationFrame(rafId)
          rafId = 0
        }
      }, 1500)

      cleanupPopupPositionRef.current = () => {
        window.removeEventListener('resize', onAnchorScroll)
        window.removeEventListener('scroll', onAnchorScroll)
        scrollParents.forEach((parent) => {
          parent.removeEventListener('scroll', onAnchorScroll)
        })
        vv?.removeEventListener('resize', onAnchorScroll)
        vv?.removeEventListener('scroll', onAnchorScroll)
        ro?.disconnect()
        if (rafId) {
          window.cancelAnimationFrame(rafId)
        }
        window.clearTimeout(stopTrackingTimer)
      }
    }

    attachObservers()
    queueMicrotask(run)
    scheduleAttempt()
    requestAnimationFrame(run)
    requestAnimationFrame(() => requestAnimationFrame(run))
    window.setTimeout(run, 0)
    window.setTimeout(() => {
      run()
    }, 80)
    window.setTimeout(run, 120)
    window.setTimeout(run, 200)
    window.setTimeout(run, 250)
    window.setTimeout(run, 400)

    const vv = window.visualViewport
    if (vv) {
      const once = () => {
        run()
        vv.removeEventListener('resize', once)
        vv.removeEventListener('scroll', once)
      }
      vv.addEventListener('resize', once, { passive: true })
      vv.addEventListener('scroll', once, { passive: true })
    }
  }, [
    cleanupPopupPositioning,
    closePopupOnParentScroll,
    expandPopupToContentWidth,
    maxPopupHeight,
    repositionPopupOnOpen,
  ])

  const handleOpen = useCallback(
    (args: object) => {
      ;(openProp as ((a: object) => void) | undefined)?.(args)
      schedulePopupLayerFix()
    },
    [openProp, schedulePopupLayerFix],
  )

  const handleClose = useCallback(
    (args: object) => {
      cleanupPopupPositioning()
      ;(closeProp as ((a: object) => void) | undefined)?.(args)
    },
    [cleanupPopupPositioning, closeProp],
  )

  const handleDestroyed = useCallback(() => {
    cleanupPopupPositioning()
    destroyedProp?.()
  }, [cleanupPopupPositioning, destroyedProp])

  return (
    <div
      className={`syncfusion-select-wrapper flex min-w-0 flex-col ${fullWidth ? 'w-full' : ''} ${error ? 'syncfusion-select-has-error' : ''} ${className}`}
    >
      {label != null && <FormLabel htmlFor={id}>{label}</FormLabel>}
      <div
        className={`syncfusion-select-ddl-slot min-w-0 ${fullWidth ? 'w-full self-stretch' : ''}`}
      >
        <DropDownListComponent
          ref={ddlRef}
          {...props}
          width={resolvedWidth}
          floatLabelType={resolvedFloatLabelType}
          open={handleOpen}
          close={handleClose}
          destroyed={handleDestroyed}
          change={handleChange}
          cssClass={cssClass}
          placeholder={placeholder}
          dataSource={dataSource as any}
          fields={fields}
          filterType={filterType}
          zIndex={zIndex}
          htmlAttributes={Object.keys(htmlAttrs).length > 0 ? htmlAttrs : undefined}
          noRecordsTemplate={() => (
            <div style={noRecordsCenteredStyle}>{noRecordsMessage}</div>
          )}
        />
      </div>
    </div>
  )
}
