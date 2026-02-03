import { DropDownListComponent } from '@syncfusion/ej2-react-dropdowns'
import styled from 'styled-components'
import type { DropDownListModel } from '@syncfusion/ej2-dropdowns'
import { MdKeyboardArrowDown } from 'react-icons/md'

/**
 * Styled wrapper for Syncfusion DropDownListComponent
 * Applies custom styling to match design specifications
 */
const StyledSelectWrapper = styled.div`
  width: 100%;
  position: relative;

  .e-input-group {
    border: 1px solid #d1d5db !important;
    box-shadow: 0px 1px 2px 0px rgba(0, 0, 0, 0.05) !important;
    background: #f9fafb !important;
    width: 100% !important;
    height: 30px !important;
    border-radius: 4px !important;
    border-width: 1px !important;
    margin-bottom: 0 !important;
    opacity: 1;
  }

  .e-input-group .e-input {
    padding-left: 12px !important;
    background: #f9fafb !important;
    height: 30px !important;
    border: none !important;
    border-radius: 4px !important;
    color: #111827 !important;
    font-size: 13px;
  }

  .e-dropdownlist{
    height: 28px !important;
    min-height: 28px !important;
    max-height: 28px !important;
    font-size: 13px !important;
  }

  .e-input-group:focus-within {
    border-color: #d1d5db !important;
    box-shadow: 0px 1px 2px 0px rgba(0, 0, 0, 0.05) !important;
  }

  .e-input-group .e-input:focus {
    outline: none !important;
    background: #f9fafb !important;
  }

  .e-input-group .e-input::placeholder {
    color: #9ca3af !important;
  }

  .e-input-group.e-disabled {
    background: #f3f4f6 !important;
    opacity: 0.6;
  }

  .e-input-group.e-disabled .e-input {
    background: #f3f4f6 !important;
  }

  /* Dropdown popup styling */
  .e-dropdownbase .e-list-item {
    padding: 8px 12px;
    font-size: 14px;
    color: #111827;
  }

  .e-dropdownbase .e-list-item:hover,
  .e-dropdownbase .e-list-item.e-hover {
    background: #f3f4f6;
  }

  .e-dropdownbase .e-list-item.e-active {
    background: #e5e7eb;
    color: #111827;
  }

  .e-input-group-icon{
    display: none !important;
  }
`

const IconWrapper = styled.div`
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  pointer-events: none;
  z-index: 1;
  display: flex;
  align-items: center;
  color: #6b7280;
  font-size: 20px;
`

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
}

/**
 * Styled Syncfusion Select/Dropdown Component
 * 
 * Usage:
 * ```tsx
 * import { SyncfusionSelect } from '@jadwalh-field/ui'
 * 
 * const options = [
 *   { value: '1', text: 'Option 1' },
 *   { value: '2', text: 'Option 2' },
 * ]
 * 
 * <SyncfusionSelect 
 *   placeholder="Select an option" 
 *   dataSource={options}
 *   value={selectedValue}
 *   change={(e) => setSelectedValue(e.value)}
 * />
 * ```
 */
export function SyncfusionSelect({
  className = '',
  fullWidth = true,
  placeholder = 'Select an option',
  dataSource = [],
  fields = { value: 'value', text: 'text' },
  ...props
}: SyncfusionSelectProps) {
  return (
    <StyledSelectWrapper className={className}>
      <DropDownListComponent
        {...props}
        cssClass="e-outline"
        placeholder={placeholder}
        dataSource={dataSource as any}
        fields={fields}
      />
      <IconWrapper>
        <MdKeyboardArrowDown />
      </IconWrapper>
    </StyledSelectWrapper>
  )
}
