import { DropDownListComponent } from '@syncfusion/ej2-react-dropdowns'
import type { DropDownListModel } from '@syncfusion/ej2-dropdowns'
import { FormLabel } from './FormLabel'
import { useSelectNoRecordsMessage } from './SelectNoRecordsContext'
import { useCallback, useRef, type CSSProperties, type ReactNode } from 'react'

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
   * After the popup opens, re-anchors it to the input and re-runs collision.
   * Use inside fixed / transformed containers (e.g. Syncfusion `Modal` / `Dialog`) where the first
   * layout pass can misplace the list on narrow viewports (notably LTR + scrollable dialog content).
   */
  repositionPopupOnOpen?: boolean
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
  open: openProp,
  ...props
}: SyncfusionSelectProps) {
  const noRecordsMessage = useSelectNoRecordsMessage()
  const ddlRef = useRef<DropDownListComponent>(null)
  const cssClass = ['e-outline', cssClassProp].filter(Boolean).join(' ')
  const htmlAttrs: Record<string, string> = {
    ...(props.htmlAttributes as Record<string, string> | undefined),
    ...(id && { id }),
  }

  const handleOpen = useCallback(
    (args: object) => {
      ;(openProp as ((a: object) => void) | undefined)?.(args)
      if (!repositionPopupOnOpen) return
      const fix = () => {
        const inst = ddlRef.current as unknown as {
          popupObj?: { refreshPosition: (t: HTMLElement) => void; resolveCollision: () => void }
          inputWrapper?: { container: HTMLElement }
        }
        const anchor = inst?.inputWrapper?.container
        if (inst?.popupObj && anchor) {
          inst.popupObj.refreshPosition(anchor)
          inst.popupObj.resolveCollision()
        }
      }
      // DropDownList `open` runs before `popupObj.show()` completes; defer fixes until after layout.
      setTimeout(() => {
        fix()
        requestAnimationFrame(fix)
      }, 0)
      setTimeout(fix, 120)
    },
    [openProp, repositionPopupOnOpen],
  )

  return (
    <div className={`syncfusion-select-wrapper w-full ${error ? 'syncfusion-select-has-error' : ''} ${className}`}>
      {label != null && <FormLabel htmlFor={id}>{label}</FormLabel>}
      <DropDownListComponent
        ref={ddlRef}
        {...props}
        open={handleOpen}
        cssClass={cssClass}
        placeholder={placeholder}
        dataSource={dataSource as any}
        fields={fields}
        filterType={filterType}
        htmlAttributes={Object.keys(htmlAttrs).length > 0 ? htmlAttrs : undefined}
        noRecordsTemplate={() => (
          <div style={noRecordsCenteredStyle}>{noRecordsMessage}</div>
        )}
      />
    </div>
  )
}
