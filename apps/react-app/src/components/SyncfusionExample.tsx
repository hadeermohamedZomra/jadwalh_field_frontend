import { ButtonComponent } from '@syncfusion/ej2-react-buttons'
import { DatePickerComponent } from '@syncfusion/ej2-react-calendars'
import { TextBoxComponent } from '@syncfusion/ej2-react-inputs'

/**
 * Example component demonstrating Syncfusion components
 */
export function SyncfusionExample() {
  return (
    <div style={{ padding: '2rem', maxWidth: '600px' }}>
      <h2>Syncfusion Components Example</h2>
      
      <div style={{ marginBottom: '1rem' }}>
        <h3>Button</h3>
        <ButtonComponent>Click Me</ButtonComponent>
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <h3>Date Picker</h3>
        <DatePickerComponent placeholder="Select a date" />
      </div>

      <div style={{ marginBottom: '1rem' }}>
        <h3>Text Input</h3>
        <TextBoxComponent placeholder="Enter text" />
      </div>
    </div>
  )
}
