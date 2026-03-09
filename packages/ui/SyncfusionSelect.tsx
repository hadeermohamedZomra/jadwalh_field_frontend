import { DropDownListComponent } from '@syncfusion/ej2-react-dropdowns'
import type { DropDownListModel } from '@syncfusion/ej2-dropdowns'
import { FormLabel } from './FormLabel'
import type { ReactNode } from 'react'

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
}

/**
 * Syncfusion Select styled with Tailwind: same as input, 38px height, 8px radius.
 * Uses Syncfusion's built-in dropdown arrow. Overrides in app CSS via .syncfusion-select-wrapper.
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
  ...props
}: SyncfusionSelectProps) {
  return (
    <div className={`syncfusion-select-wrapper w-full ${error ? 'syncfusion-select-has-error' : ''} ${className}`}>
      {label != null && <FormLabel htmlFor={id}>{label}</FormLabel>}
      <DropDownListComponent
        {...props}
        cssClass="e-outline"
        placeholder={placeholder}
        dataSource={dataSource as any}
        fields={fields}
        filterType={filterType}
      />
    </div>
  )
}
