import { TextBoxComponent } from '@syncfusion/ej2-react-inputs'
import styled from 'styled-components'
import type { TextBoxModel } from '@syncfusion/ej2-inputs'

/**
 * Styled wrapper for Syncfusion TextBoxComponent
 * Applies custom styling to match design specifications
 */
const StyledTextBoxWrapper = styled.div<{ fullWidth?: boolean }>`
  width: 100%;
  .e-input-group {
    border: 1px solid #d1d5db !important;
    box-shadow: 0px 1px 2px 0px rgba(0, 0, 0, 0.05) !important;
    background: #F9FAFB !important;
    width: 100% !important;
    height: 30px !important;
    max-height: 30px !important;
    border-radius: 4px !important;
    border-width: 1px !important;
    opacity: 1;
  }

  .e-input-group .e-input {
    padding-left: 12px !important;
    background: #f9fafb !important;
    height: 30px !important;
    border: 1px solid #d1d5db !important;
    min-height: 30px !important;
    max-height: 30px !important;
    border-radius: 4px !important;
    color: #111827 !important;
    font-size: 13px;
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
`

interface SyncfusionInputProps extends Omit<TextBoxModel, 'value' | 'placeholder' | 'floatLabelType' | 'change'> {
  className?: string
  fullWidth?: boolean
  placeholder?: string
  value?: string | number
  floatLabelType?: 'Auto' | 'Always' | 'Never'
  type?: 'text' | 'password' | 'email' | 'number' | 'tel' | 'url' | 'search' | 'date' | 'time' | 'datetime-local' | 'month' | 'week' | 'color' | 'file' | 'range' | 'textarea' | 'select' | 'checkbox' | 'radio' | 'submit' | 'reset' | 'button' | 'image' | 'hidden' | 'datetime' | 'email' | 'month' | 'number' | 'password' | 'search' | 'tel' | 'text' | 'time' | 'url' | 'week'
  change?: (args: any) => void
}

/**
 * Styled Syncfusion Text Input Component
 * 
 * Usage:
 * ```tsx
 * import { SyncfusionInput } from '@jadwalh-field/ui'
 * 
 * <SyncfusionInput 
 *   placeholder="Enter text" 
 *   value={value}
 *   change={(e) => setValue(e.value)}
 * />
 * ```
 */
export function SyncfusionInput({
  className = '',
  fullWidth = true,
  type = 'text',
  ...props
}: SyncfusionInputProps) {
  return (
    <StyledTextBoxWrapper className={className} fullWidth={fullWidth}>
      <TextBoxComponent
        {...props}
        cssClass="e-outline"
        type={type}
      />
    </StyledTextBoxWrapper>
  )
}
