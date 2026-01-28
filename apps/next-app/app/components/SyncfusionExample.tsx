'use client'

import { ButtonComponent } from '@syncfusion/ej2-react-buttons'
import { DatePickerComponent } from '@syncfusion/ej2-react-calendars'
import { TextBoxComponent } from '@syncfusion/ej2-react-inputs'

/**
 * Example component demonstrating Syncfusion components
 */
export function SyncfusionExample() {
  return (
    <div className="p-8 max-w-2xl">
      <h2 className="text-2xl font-bold mb-4">Syncfusion Components Example</h2>
      
      <div className="mb-4">
        <h3 className="text-lg font-semibold mb-2">Button</h3>
        <ButtonComponent>Click Me</ButtonComponent>
      </div>

      <div className="mb-4">
        <h3 className="text-lg font-semibold mb-2">Date Picker</h3>
        <DatePickerComponent placeholder="Select a date" />
      </div>

      <div className="mb-4">
        <h3 className="text-lg font-semibold mb-2">Text Input</h3>
        <TextBoxComponent placeholder="Enter text" />
      </div>
    </div>
  )
}
