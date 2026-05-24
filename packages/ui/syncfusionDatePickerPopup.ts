/** Syncfusion DatePicker calendar popups render in a body portal (see ej2 `e-popup-wrapper`). */
export function isInsideSyncfusionDatePickerPopup(
  target: EventTarget | null,
): boolean {
  if (!(target instanceof Element)) return false;
  return !!(
    target.closest(".e-datepicker.e-popup-wrapper") ||
    target.closest(".e-date-modal") ||
    target.closest(".e-datepicker .e-calendar")
  );
}
