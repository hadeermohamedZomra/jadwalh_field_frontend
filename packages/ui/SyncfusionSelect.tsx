import { DropDownListComponent } from '@syncfusion/ej2-react-dropdowns'
import type { DropDownListModel } from '@syncfusion/ej2-dropdowns'
import { FormLabel } from './FormLabel'
import { useSelectNoRecordsMessage } from './SelectNoRecordsContext'
import { useCallback, useRef, type CSSProperties, type ReactNode } from 'react'

const VIEWPORT_MARGIN = 8
const POPUP_GAP = 4
const MAX_POPUP_HEIGHT = 240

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
  popupObj?: {
    element: HTMLElement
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
  fields?: { value?: string; text?: string }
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

function positionPopupFixed(
  anchor: HTMLElement,
  popupEl: HTMLElement,
  zIndex: number,
) {
  const rect = anchor.getBoundingClientRect()
  const rtl = getComputedStyle(anchor).direction === 'rtl'
  const vw = window.innerWidth
  const vh = window.innerHeight
  const popupWidth = Math.min(
    Math.max(rect.width, popupEl.offsetWidth || 0),
    vw - VIEWPORT_MARGIN * 2,
  )
  let left = rtl ? rect.right - popupWidth : rect.left
  left = Math.max(
    VIEWPORT_MARGIN,
    Math.min(left, vw - popupWidth - VIEWPORT_MARGIN),
  )

  const desiredHeight = Math.min(
    MAX_POPUP_HEIGHT,
    Math.max(popupEl.offsetHeight || 0, 120),
  )
  const spaceBelow = vh - VIEWPORT_MARGIN - rect.bottom - POPUP_GAP
  const spaceAbove = rect.top - VIEWPORT_MARGIN - POPUP_GAP
  const openAbove = spaceBelow < desiredHeight && spaceAbove > spaceBelow
  const maxHeight = Math.max(
    0,
    Math.min(MAX_POPUP_HEIGHT, openAbove ? spaceAbove : spaceBelow),
  )

  popupEl.style.setProperty('position', 'fixed', 'important')
  popupEl.style.setProperty('box-sizing', 'border-box', 'important')
  popupEl.style.setProperty('left', `${left}px`, 'important')
  popupEl.style.setProperty('right', 'auto', 'important')
  popupEl.style.setProperty('width', `${popupWidth}px`, 'important')
  popupEl.style.setProperty('max-height', `${maxHeight}px`, 'important')
  popupEl.style.setProperty('z-index', String(zIndex), 'important')
  popupEl.style.setProperty('visibility', 'visible', 'important')

  if (openAbove) {
    popupEl.style.setProperty('top', 'auto', 'important')
    popupEl.style.setProperty('bottom', `${vh - rect.top + POPUP_GAP}px`, 'important')
  } else {
    popupEl.style.setProperty('bottom', 'auto', 'important')
    popupEl.style.setProperty('top', `${rect.bottom + POPUP_GAP}px`, 'important')
  }
}

function applyPopupScrollContainment(popupEl: HTMLElement) {
  popupEl.style.setProperty('overscroll-behavior', 'contain', 'important')
  popupEl.style.setProperty('touch-action', 'pan-y', 'important')

  popupEl
    .querySelectorAll<HTMLElement>('.e-content, .e-list-parent, .e-dropdownbase')
    .forEach((element) => {
      element.style.setProperty('overscroll-behavior', 'contain', 'important')
      element.style.setProperty('-webkit-overflow-scrolling', 'touch', 'important')
      element.style.setProperty('touch-action', 'pan-y', 'important')
    })
}

/**
 * Syncfusion Select styled with Tailwind: same as input, 38px height, 8px radius.
 * Uses Syncfusion's built-in dropdown arrow. Overrides in app CSS via .syncfusion-select-wrapper.
 * "No records" message comes from SelectNoRecordsContext (app provides localized string) and is centered in the dropdown.
 */
export function SyncfusionSelect({
  className = '',
  fullWidth = true,
  placeholder = 'Select an option',
  dataSource = [],
  fields = { value: 'value', text: 'text' },
  error = false,
  id,
  label,
  filterType = 'Contains',
  cssClass: cssClassProp,
  repositionPopupOnOpen = false,
  closePopupOnParentScroll = false,
  zIndex = 100000,
  open: openProp,
  close: closeProp,
  destroyed: destroyedProp,
  ...props
}: SyncfusionSelectProps) {
  const noRecordsMessage = useSelectNoRecordsMessage()
  const ddlRef = useRef<DropDownListComponent>(null)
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
    if (!repositionPopupOnOpen) return

    const run = () => {
      const inst = ddlRef.current as unknown as SelectPopupInstance | null
      const anchor = inst?.inputWrapper?.container
      const popup = inst?.popupObj
      if (!anchor || !popup?.element) return false

      // Hide only the first paint until the popup is anchored to the field.
      if (popup.element.dataset.cursorFixedPopupReady !== 'true') {
        popup.element.style.setProperty('visibility', 'hidden', 'important')
      }
      positionPopupFixed(anchor, popup.element, zIndexRef.current)
      applyPopupScrollContainment(popup.element)
      popup.element.dataset.cursorFixedPopupReady = 'true'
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

      cleanupPopupPositionRef.current = () => {
        window.removeEventListener('resize', onAnchorScroll)
        window.removeEventListener('scroll', onAnchorScroll)
        scrollParents.forEach((parent) => {
          parent.removeEventListener('scroll', onAnchorScroll)
        })
        vv?.removeEventListener('resize', onAnchorScroll)
        vv?.removeEventListener('scroll', onAnchorScroll)
        ro?.disconnect()
      }
    }

    attachObservers()
    scheduleAttempt()
    window.setTimeout(() => {
      run()
    }, 80)
  }, [cleanupPopupPositioning, closePopupOnParentScroll, repositionPopupOnOpen])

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
    <div className={`syncfusion-select-wrapper w-full ${error ? 'syncfusion-select-has-error' : ''} ${className}`}>
      {label != null && <FormLabel htmlFor={id}>{label}</FormLabel>}
      <DropDownListComponent
        ref={ddlRef}
        {...props}
        open={handleOpen}
        close={handleClose}
        destroyed={handleDestroyed}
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
  )
}
