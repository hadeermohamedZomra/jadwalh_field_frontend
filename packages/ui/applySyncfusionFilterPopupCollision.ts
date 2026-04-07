/**
 * Enables viewport-aware flip for Syncfusion popup-based filter UIs (DatePicker, etc.),
 * matching the behavior of {@link useFilterDropdownFixedStyle} for custom filter dropdowns.
 */
export function applySyncfusionFilterPopupCollision(
  popup:
    | {
        setProperties: (props: {
          collision?: { X?: 'none' | 'flip' | 'fit'; Y?: 'none' | 'flip' | 'fit' }
        }) => void
        refreshPosition: (target?: HTMLElement, collision?: boolean) => void
      }
    | undefined
    | null,
): void {
  if (!popup) return
  popup.setProperties({ collision: { X: 'flip', Y: 'flip' } })
  popup.refreshPosition(undefined, true)
}
