import { ComboBoxComponent } from '@syncfusion/ej2-react-dropdowns'
import type { ComboBoxModel } from '@syncfusion/ej2-dropdowns'
import { FormLabel } from './FormLabel'
import { useSelectNoRecordsMessage } from './SelectNoRecordsContext'
import type { CSSProperties, ReactNode } from 'react'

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
  ...props
}: SyncfusionComboBoxProps) {
  const noRecordsMessage = useSelectNoRecordsMessage()
  const cssClass = ['e-outline', cssClassProp].filter(Boolean).join(' ')
  const htmlAttrs: Record<string, string> = {
    ...(props.htmlAttributes as Record<string, string> | undefined),
    ...(id && { id }),
  }

  return (
    <div
      className={`syncfusion-select-wrapper w-full ${error ? 'syncfusion-select-has-error' : ''} ${className}`}
      style={fullWidth ? undefined : { width: 'auto' }}
    >
      {label != null && <FormLabel htmlFor={id}>{label}</FormLabel>}
      <ComboBoxComponent
        {...props}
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
