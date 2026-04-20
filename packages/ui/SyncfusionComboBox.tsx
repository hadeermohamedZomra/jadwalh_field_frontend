import { ComboBoxComponent } from '@syncfusion/ej2-react-dropdowns'
import type { ComboBoxModel } from '@syncfusion/ej2-dropdowns'
import { FormLabel } from './FormLabel'
import { useSelectNoRecordsMessage } from './SelectNoRecordsContext'
import { useCallback, useRef, type CSSProperties, type ReactNode } from 'react'

/**
 * Syncfusion marks `inputWrapper` / `dropDownClick` protected.
 *
 * ComboBox (unlike DropDownList) only wires `dropDownClick` to the **arrow** in Syncfusion.
 * On **fine pointer** (mouse) we add `mousedown` on the input wrapper so the whole field opens.
 * Touch (Mobile Safari in modals): `pointerdown` / guarded `touchstart` + `preventDefault` so the
 * synthetic `mousedown` does not double-fire (open then close). We skip the extra `mousedown`
 * listener when `(pointer: coarse)` so touch-only phones do not get that duplicate.
 * After open, we re-run Syncfusion popup positioning / z-index (keyboard + visual viewport).
 */
type ComboBoxWireTarget = {
  inputWrapper: {
    container: HTMLElement
    buttons: HTMLElement[]
    clearButton: HTMLElement | null
  }
  dropDownClick: (e: MouseEvent) => void
}

type ComboPopupInstance = {
  hidePopup?: () => void
  refreshPopup?: () => void
  popupObj?: {
    element: HTMLElement
    refreshPosition: (target: HTMLElement) => void
    resolveCollision?: () => void
  }
  inputWrapper?: { container: HTMLElement }
}

const MODAL_POPUP_Z_INDEX = 2147483000

const noRecordsCenteredStyle: CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  padding: '8px 12px',
  minHeight: 40,
  width: '100%',
  boxSizing: 'border-box',
}

export interface SyncfusionComboBoxProps
  extends Omit<ComboBoxModel, 'enabled' | 'dataSource'> {
  className?: string
  fullWidth?: boolean
  dataSource: Record<string, unknown>[]
  label?: ReactNode
  error?: boolean
  disabled?: boolean
  id?: string
  /**
   * When true, popup layer fix only sets z-index and repositions — skips `refreshPopup()`.
   * Syncfusion can leave the list visually empty after many filter/open cycles; skipping refresh
   * avoids corrupting the dropdown list while keeping the modal stacking fix.
   */
  popupLayerFixSkipRefresh?: boolean
  /** Runs after the dropdown popup closes (Syncfusion `close` event). */
  onAfterPopupClose?: () => void
}

/**
 * Syncfusion ComboBox with optional filtering (type-to-search), styled like {@link SyncfusionSelect}.
 * Pass `allowFiltering={true}` and a `filtering` handler using `preventDefaultAction` + `updateData`
 * to match on multiple fields (e.g. name and description).
 */
export function SyncfusionComboBox({
  className = '',
  fullWidth = true,
  placeholder = 'Select an option',
  dataSource = [],
  fields = { value: 'value', text: 'text' },
  error = false,
  id,
  label,
  disabled = false,
  allowFiltering = true,
  allowCustom = false,
  filterType = 'Contains',
  showClearButton = true,
  zIndex = 100000,
  cssClass: cssClassProp,
  created: userCreated,
  destroyed: userDestroyed,
  open: userOnOpen,
  close: userOnClose,
  popupLayerFixSkipRefresh = false,
  onAfterPopupClose,
  ...props
}: SyncfusionComboBoxProps) {
  const noRecordsMessage = useSelectNoRecordsMessage()
  const cssClass = ['e-outline', cssClassProp].filter(Boolean).join(' ')
  const htmlAttrs: Record<string, string> = {
    ...(props.htmlAttributes as Record<string, string> | undefined),
    ...(id && { id }),
  }

  const comboRef = useRef<ComboBoxComponent | null>(null)
  const zIndexRef = useRef(zIndex)
  zIndexRef.current = zIndex

  const containerTouchWireRef = useRef<{
    el: HTMLElement
    pointerDown?: (e: PointerEvent) => void
    touchStart?: (e: TouchEvent) => void
    mouseDown?: (e: MouseEvent) => void
  } | null>(null)
  const wireRetryTimersRef = useRef<number[]>([])

  const clearContainerWire = useCallback(() => {
    const w = containerTouchWireRef.current
    if (!w) return
    if (w.pointerDown) {
      w.el.removeEventListener('pointerdown', w.pointerDown)
    }
    if (w.touchStart) {
      w.el.removeEventListener('touchstart', w.touchStart)
    }
    if (w.mouseDown) {
      w.el.removeEventListener('mousedown', w.mouseDown)
    }
    containerTouchWireRef.current = null
  }, [])

  const clearWireRetryTimers = useCallback(() => {
    wireRetryTimersRef.current.forEach((id) => window.clearTimeout(id))
    wireRetryTimersRef.current = []
  }, [])

  const schedulePopupLayerFix = useCallback(() => {
    const run = () => {
      const inst = comboRef.current as unknown as ComboPopupInstance | null
      const container = inst?.inputWrapper?.container
      const popup = inst?.popupObj
      if (!inst || !container || !popup?.element) return

      const popupZIndex = Math.max(zIndexRef.current, MODAL_POPUP_Z_INDEX)
      popup.element.style.setProperty('z-index', String(popupZIndex), 'important')
      if (!popupLayerFixSkipRefresh) {
        inst.refreshPopup?.()
      }
      popup.refreshPosition(container)
      popup.resolveCollision?.()
    }

    const attachResizeObserver = () => {
      const inst = comboRef.current as unknown as ComboPopupInstance | null
      const el = inst?.popupObj?.element
      if (!el || typeof ResizeObserver === 'undefined') return
      let debounce: number | undefined
      const ro = new ResizeObserver(() => {
        window.clearTimeout(debounce)
        debounce = window.setTimeout(run, 0)
      })
      ro.observe(el)
      window.setTimeout(() => {
        ro.disconnect()
        window.clearTimeout(debounce)
      }, 800)
    }

    queueMicrotask(run)
    requestAnimationFrame(run)
    requestAnimationFrame(() => requestAnimationFrame(run))
    window.setTimeout(() => {
      run()
      requestAnimationFrame(run)
    }, 0)
    window.setTimeout(run, 80)
    window.setTimeout(run, 120)
    window.setTimeout(run, 200)
    window.setTimeout(run, 250)
    window.setTimeout(run, 400)
    queueMicrotask(attachResizeObserver)
    window.setTimeout(attachResizeObserver, 0)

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
  }, [popupLayerFixSkipRefresh])

  const mergedOpen = useCallback(
    (e: object) => {
      ;(userOnOpen as ((a: object) => void) | undefined)?.(e)
      schedulePopupLayerFix()
    },
    [userOnOpen, schedulePopupLayerFix],
  )

  const mergedClose = useCallback(
    (e: object) => {
      ;(userOnClose as ((a: object) => void) | undefined)?.(e)
      onAfterPopupClose?.()
    },
    [userOnClose, onAfterPopupClose],
  )

  const wireContainerTouchHandlers = useCallback(
    (attempt = 0) => {
      const inst = comboRef.current as unknown as ComboBoxWireTarget | null
      const container = inst?.inputWrapper?.container
      if (!inst || !container) {
        if (attempt < 8) {
          const retryId = window.setTimeout(
            () => wireContainerTouchHandlers(attempt + 1),
            attempt === 0 ? 0 : 40,
          )
          wireRetryTimersRef.current.push(retryId)
        }
        return
      }

      clearContainerWire()

      let lastTouchOpenGestureAt = 0
      const gestureDedupeMs = 450

      const shouldIgnoreTarget = (t: EventTarget | null) => {
        if (!(t instanceof Node)) return true
        const { buttons, clearButton } = inst.inputWrapper
        if (buttons?.[0]?.contains(t)) return true
        if (clearButton?.contains(t)) return true
        return false
      }

      const openFromTouchUi = (e: PointerEvent | TouchEvent) => {
        if (shouldIgnoreTarget(e.target)) return
        lastTouchOpenGestureAt = Date.now()
        inst.dropDownClick(e as unknown as MouseEvent)
        schedulePopupLayerFix()
      }

      const onPointerDown = (e: PointerEvent) => {
        if (!e.isPrimary || e.button === 2) return
        if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return
        if (shouldIgnoreTarget(e.target)) return
        e.preventDefault()
        openFromTouchUi(e)
      }

      const onTouchStart = (e: TouchEvent) => {
        if (e.touches.length !== 1) return
        if (shouldIgnoreTarget(e.target)) return
        if (Date.now() - lastTouchOpenGestureAt < gestureDedupeMs) {
          /* Same tap as `pointerdown`: still block the synthetic mouse sequence. */
          e.preventDefault()
          return
        }
        e.preventDefault()
        openFromTouchUi(e)
      }

      const wire: {
        el: HTMLElement
        pointerDown?: (e: PointerEvent) => void
        touchStart?: (e: TouchEvent) => void
        mouseDown?: (e: MouseEvent) => void
      } = { el: container }

      if (typeof window.PointerEvent !== 'undefined') {
        container.addEventListener('pointerdown', onPointerDown)
        wire.pointerDown = onPointerDown
        /* Fallback when WebKit does not emit pointer events for the inner input (seen in iOS + modal). */
        container.addEventListener('touchstart', onTouchStart, { passive: false })
        wire.touchStart = onTouchStart
      } else {
        container.addEventListener('touchstart', onTouchStart, { passive: false })
        wire.touchStart = onTouchStart
      }

      const useMouseDownForWholeField =
        typeof window.matchMedia !== 'function' ||
        window.matchMedia('(pointer: fine)').matches

      if (useMouseDownForWholeField) {
        const onMouseDown = (e: MouseEvent) => {
          if (e.button === 2) return
          if (shouldIgnoreTarget(e.target)) return
          inst.dropDownClick(e)
        }
        container.addEventListener('mousedown', onMouseDown)
        wire.mouseDown = onMouseDown
      }

      containerTouchWireRef.current = wire
    },
    [clearContainerWire, schedulePopupLayerFix],
  )

  const handleCreated = useCallback(() => {
    userCreated?.()
    clearWireRetryTimers()
    wireContainerTouchHandlers(0)
  }, [userCreated, clearWireRetryTimers, wireContainerTouchHandlers])

  const handleDestroyed = useCallback(() => {
    clearWireRetryTimers()
    clearContainerWire()
    const inst = comboRef.current as unknown as ComboPopupInstance | null
    inst?.hidePopup?.()
    userDestroyed?.()
  }, [clearContainerWire, clearWireRetryTimers, userDestroyed])

  return (
    <div
      className={`syncfusion-select-wrapper w-full ${error ? 'syncfusion-select-has-error' : ''} ${className}`}
      style={fullWidth ? undefined : { width: 'auto' }}
    >
      {label != null && <FormLabel htmlFor={id}>{label}</FormLabel>}
      <ComboBoxComponent
        ref={comboRef}
        {...props}
        created={handleCreated}
        destroyed={handleDestroyed}
        open={mergedOpen}
        close={mergedClose}
        cssClass={cssClass}
        placeholder={placeholder}
        dataSource={dataSource as ComboBoxModel['dataSource']}
        fields={fields}
        enabled={!disabled}
        allowFiltering={allowFiltering}
        allowCustom={allowCustom}
        filterType={filterType}
        showClearButton={showClearButton}
        zIndex={zIndex}
        width={fullWidth ? '100%' : (props.width as string | number | undefined)}
        htmlAttributes={Object.keys(htmlAttrs).length > 0 ? htmlAttrs : undefined}
        noRecordsTemplate={() => (
          <div style={noRecordsCenteredStyle}>{noRecordsMessage}</div>
        )}
      />
    </div>
  )
}
