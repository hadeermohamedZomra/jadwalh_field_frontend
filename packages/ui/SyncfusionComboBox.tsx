import { ComboBoxComponent } from '@syncfusion/ej2-react-dropdowns'
import type { ComboBoxModel } from '@syncfusion/ej2-dropdowns'
import { FormLabel } from './FormLabel'
import { useSelectNoRecordsMessage } from './SelectNoRecordsContext'
import { useCallback, useRef, type CSSProperties, type ReactNode } from 'react'

/** Syncfusion marks `inputWrapper` / `dropDownClick` protected; we mirror DropDownList’s container mousedown wiring. */
type ComboBoxWireTarget = {
  inputWrapper: {
    container: HTMLElement
    buttons: HTMLElement[]
    clearButton: HTMLElement | null
  }
  dropDownClick: (e: MouseEvent) => void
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

export interface SyncfusionComboBoxProps
  extends Omit<ComboBoxModel, 'enabled' | 'dataSource'> {
  className?: string
  fullWidth?: boolean
  dataSource: Record<string, unknown>[]
  label?: ReactNode
  error?: boolean
  disabled?: boolean
  id?: string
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
  ...props
}: SyncfusionComboBoxProps) {
  const noRecordsMessage = useSelectNoRecordsMessage()
  const cssClass = ['e-outline', cssClassProp].filter(Boolean).join(' ')
  const htmlAttrs: Record<string, string> = {
    ...(props.htmlAttributes as Record<string, string> | undefined),
    ...(id && { id }),
  }

  const comboRef = useRef<ComboBoxComponent | null>(null)
  const containerMouseDownWireRef = useRef<{
    el: HTMLElement
    fn: (e: MouseEvent) => void
  } | null>(null)

  const handleCreated = useCallback(() => {
    userCreated?.()
    queueMicrotask(() => {
      const inst = comboRef.current as unknown as ComboBoxWireTarget | null
      const container = inst?.inputWrapper?.container
      if (!inst || !container) return

      const onContainerMouseDown = (e: MouseEvent) => {
        const t = e.target
        if (!(t instanceof Node)) return
        const { buttons, clearButton } = inst.inputWrapper
        if (buttons?.[0]?.contains(t)) return
        if (clearButton?.contains(t)) return
        inst.dropDownClick(e)
      }

      container.addEventListener('mousedown', onContainerMouseDown)
      containerMouseDownWireRef.current = { el: container, fn: onContainerMouseDown }
    })
  }, [userCreated])

  const handleDestroyed = useCallback(() => {
    const w = containerMouseDownWireRef.current
    if (w) {
      w.el.removeEventListener('mousedown', w.fn)
      containerMouseDownWireRef.current = null
    }
    userDestroyed?.()
  }, [userDestroyed])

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
