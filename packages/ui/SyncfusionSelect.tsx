import { DropDownListComponent } from '@syncfusion/ej2-react-dropdowns'
import type { DropDownListModel } from '@syncfusion/ej2-dropdowns'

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
  /** When true, shows error border (red). Use with form validation. */
  error?: boolean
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
  ...props
}: SyncfusionSelectProps) {
  return (
    <div className={`syncfusion-select-wrapper w-full font-sans ${error ? 'syncfusion-select-has-error' : ''} ${className}`}>
      <DropDownListComponent
        {...props}
        cssClass="e-outline"
        placeholder={placeholder}
        dataSource={dataSource as any}
        fields={fields}
      />
    </div>
  )
}
